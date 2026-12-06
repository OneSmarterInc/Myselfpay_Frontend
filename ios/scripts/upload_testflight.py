"""Upload a built IPA only when explicitly requested by the workflow."""
import base64, json, os, pathlib, re, subprocess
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
    result = subprocess.run(['xcrun', 'altool', '--upload-app', '--type', 'ios', '--file', str(ipas[0]), '--apiKey', key_id, '--apiIssuer', os.environ['ASC_ISSUER_ID'], '--output-format', 'json'], capture_output=True, text=True)
    output = result.stdout + '\n' + result.stderr
    # altool diagnostics are essential: exit status alone does not establish ingestion.
    for name in ['ASC_PRIVATE_KEY_BASE64']:
        output = output.replace(os.environ[name], '[REDACTED]')
    output = re.sub(r'-----BEGIN PRIVATE KEY-----.*?-----END PRIVATE KEY-----', '[REDACTED]', output, flags=re.S)
    output = re.sub(r'eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+', '[REDACTED JWT]', output)
    print(output[-12000:])
    if result.returncode: raise SystemExit('Apple rejected the upload; see the sanitized diagnostics above.')
    try:
        report = json.loads(result.stdout)
    except ValueError:
        raise SystemExit('Apple upload did not return the expected JSON receipt. Inspect the diagnostics above.') from None
    if report.get('product-errors') or report.get('errors'):
        raise SystemExit('Apple reported upload errors despite the command exit status.')
    print('Upload command completed. Confirm ingestion through Apple buildUploads before declaring the build ready.')
finally:
    path.unlink(missing_ok=True)
