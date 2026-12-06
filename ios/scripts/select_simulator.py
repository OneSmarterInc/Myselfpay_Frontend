import json, subprocess
value=json.loads(subprocess.check_output(['xcrun','simctl','list','devices','available','--json']))
for runtime, devices in value['devices'].items():
    if 'iOS' not in runtime: continue
    for device in devices:
        if device['name'].startswith('iPhone') and device.get('isAvailable',True):
            print(device['udid']); raise SystemExit(0)
raise SystemExit('No iPhone simulator is installed on this runner.')
