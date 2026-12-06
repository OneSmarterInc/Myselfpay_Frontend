"""Install CI-only Apple signing inputs; never print private data or passwords."""
import base64, datetime, json, os, pathlib, plistlib, secrets, subprocess, sys
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.serialization import PrivateFormat, pkcs12

TMP = pathlib.Path(os.environ['RUNNER_TEMP'])
TEAM = '73J498V493'
BUNDLE = 'com.onesmarter.myselfpay'

def command(args, label):
    result = subprocess.run(args, capture_output=True)
    if result.returncode:
        raise SystemExit(label + ' failed. Check the signing secrets; private details were not logged.')
    return result.stdout

def main():
    for key in ['IOS_P12_BASE64', 'IOS_P12_PASSWORD', 'IOS_PROFILE_BASE64']:
        if not os.environ.get(key): raise SystemExit('Missing GitHub Actions secret: ' + key)
    p12 = TMP / 'distribution.p12'
    profile = TMP / 'app.mobileprovision'
    for path, name in [(p12, 'IOS_P12_BASE64'), (profile, 'IOS_PROFILE_BASE64')]:
        path.write_bytes(base64.b64decode(os.environ[name], validate=True)); path.chmod(0o600)
    # Apple's security importer cannot read some modern OpenSSL PKCS12 encodings.
    # Re-encode only in the ephemeral runner; never write an unencrypted key.
    original_password = os.environ['IOS_P12_PASSWORD'].encode()
    try:
        key, certificate, chain = pkcs12.load_key_and_certificates(p12.read_bytes(), original_password)
    except (ValueError, TypeError):
        raise SystemExit('The P12 could not be decrypted with IOS_P12_PASSWORD.') from None
    if key is None or certificate is None:
        raise SystemExit('The P12 does not contain a signing private key and certificate.')
    compatible = (PrivateFormat.PKCS12.encryption_builder().kdf_rounds(50000)
                  .key_cert_algorithm(pkcs12.PBES.PBESv1SHA1And3KeyTripleDESCBC)
                  .hmac_hash(hashes.SHA1()).build(original_password))
    p12.write_bytes(pkcs12.serialize_key_and_certificates(b'MySelfPay Distribution', key, certificate, chain, compatible))
    metadata = plistlib.loads(command(['security', 'cms', '-D', '-i', str(profile)], 'Provisioning profile decoding'))
    if metadata['TeamIdentifier'] != [TEAM] or metadata['Entitlements'].get('application-identifier') != TEAM + '.' + BUNDLE:
        raise SystemExit('The provisioning profile does not match this Apple team and app ID.')
    if metadata['ExpirationDate'] <= datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None):
        raise SystemExit('The provisioning profile has expired.')
    if metadata.get('ProvisionedDevices') or metadata['Entitlements'].get('get-task-allow'):
        raise SystemExit('Use an App Store distribution profile, not a development/ad-hoc profile.')
    uuid = metadata['UUID']
    destination = pathlib.Path.home() / 'Library/MobileDevice/Provisioning Profiles' / (uuid + '.mobileprovision')
    destination.parent.mkdir(parents=True, exist_ok=True); destination.write_bytes(profile.read_bytes())
    keychain = TMP / 'myselfpay-signing.keychain-db'
    with open(os.environ['GITHUB_ENV'], 'a') as env:
        env.write(f'IOS_PROFILE_UUID={uuid}\nIOS_KEYCHAIN_PATH={keychain}\n')
    password = secrets.token_urlsafe(32)
    print('::add-mask::' + password)
    command(['security', 'create-keychain', '-p', password, str(keychain)], 'Temporary keychain creation')
    command(['security', 'set-keychain-settings', '-lut', '21600', str(keychain)], 'Keychain configuration')
    command(['security', 'unlock-keychain', '-p', password, str(keychain)], 'Keychain unlock')
    command(['security', 'import', str(p12), '-k', str(keychain), '-P', os.environ['IOS_P12_PASSWORD'], '-T', '/usr/bin/codesign', '-T', '/usr/bin/security'], 'Distribution certificate import')
    command(['security', 'set-key-partition-list', '-S', 'apple-tool:,apple:', '-k', password, str(keychain)], 'Signing permission configuration')
    command(['security', 'list-keychains', '-d', 'user', '-s', str(keychain)], 'Keychain search list configuration')
    identity = command(['security', 'find-identity', '-v', '-p', 'codesigning', str(keychain)], 'Signing identity check').decode()
    if 'Apple Distribution:' not in identity: raise SystemExit('No usable Apple Distribution identity is present in the P12.')
    options = {'method': 'app-store-connect', 'destination': 'export', 'teamID': TEAM, 'signingStyle': 'manual', 'signingCertificate': 'Apple Distribution', 'provisioningProfiles': {BUNDLE: uuid}, 'stripSwiftSymbols': True, 'uploadSymbols': True, 'manageAppVersionAndBuildNumber': False}
    (TMP / 'ExportOptions.plist').write_bytes(plistlib.dumps(options))
    with open(os.environ['GITHUB_ENV'], 'a') as env:
        env.write(f'IOS_PROFILE_UUID={uuid}\nIOS_KEYCHAIN_PATH={keychain}\n')
    print('Installed matching Apple Distribution profile; expires ' + metadata['ExpirationDate'].date().isoformat())
if __name__ == '__main__': main()
