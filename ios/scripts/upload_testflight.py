"""Upload a built IPA only when explicitly requested by the workflow."""
import base64, os, pathlib, subprocess
for key in ['ASC_KEY_ID', 'ASC_ISSUER_ID', 'ASC_PRIVATE_KEY_BASE64']:
    if not os.environ.get(key): raise SystemExit('Missing GitHub Actions secret: ' + key)
key_id = os.environ['ASC_KEY_ID']
if not key_id.isalnum(): raise SystemExit('Invalid App Store Connect key ID.')
folder = pathlib.Path.home() / '.appstoreconnect/private_keys'
folder.mkdir(parents=True, exist_ok=True)
path = folder / ('AuthKey_' + key_id + '.p8')
path.write_bytes(base64.b64decode(os.environ['ASC_PRIVATE_KEY_BASE64'], validate=True)); path.chmod(0o600)
ipas = list(pathlib.Path('ios/build/export').glob('*.ipa'))
if len(ipas) != 1: raise SystemExit('Expected exactly one exported IPA.')
try:
    result = subprocess.run(['xcrun', 'altool', '--upload-app', '--type', 'ios', '--file', str(ipas[0]), '--apiKey', key_id, '--apiIssuer', os.environ['ASC_ISSUER_ID']], capture_output=True, text=True)
    if result.returncode: raise SystemExit('Apple rejected the upload. Check the App Store Connect app record, key role, app version/build and processing notices.')
    print('Uploaded to App Store Connect for processing. No App Store release was submitted.')
finally:
    path.unlink(missing_ok=True)
