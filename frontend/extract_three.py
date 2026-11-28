with open(r'C:\Users\Pradnya\.gemini\antigravity\brain\45c52be7-cf72-408b-b11d-8e437fe3ae7e\.user_uploaded\media_1795681909959_2dea3643.html', 'r', encoding='utf-8') as f:
    text = f.read()

import re
# Find the script containing THREE
scripts = re.findall(r'<script>(.*?)</script>', text, re.DOTALL)
print('Total scripts:', len(scripts))
for i, s in enumerate(scripts):
    if 'THREE' in s:
        print(f'Script {i} has THREE, length: {len(s)}')
        with open(r'C:\BOARDING-PROJECTS\ADMISSIONQUEST-PROJECTS\AdmissionQuest-PROJECT\frontend\three_script.js', 'w', encoding='utf-8') as out:
            out.write(s)
        print('Saved to three_script.js')
