with open(r'C:\Users\Pradnya\.gemini\antigravity\brain\45c52be7-cf72-408b-b11d-8e437fe3ae7e\.user_uploaded\media_1795681909959_2dea3643.html', 'r', encoding='utf-8') as f:
    text = f.read()

start = text.find('class="lg-mark" src="')
if start != -1:
    start += len('class="lg-mark" src="')
    end = text.find('"', start)
    src_v2 = text[start:end]
    print('Length in listing_v2:', len(src_v2))

with open(r'C:\BOARDING-PROJECTS\ADMISSIONQUEST-PROJECTS\AdmissionQuest-PROJECT\frontend\src\data\logoBase64.ts', 'r', encoding='utf-8') as f:
    ts_text = f.read()

s2 = ts_text.find('"data:image/png;base64,')
if s2 != -1:
    s2 += 1
    e2 = ts_text.find('"', s2)
    src_ts = ts_text[s2:e2]
    print('Length in logoBase64.ts:', len(src_ts))
    print('Identical:', src_v2 == src_ts)

# Save the exact base64 into a standalone png file to see if it's a valid image
import base64
b64_data = src_v2.split(',', 1)[1]
try:
    img_bytes = base64.b64decode(b64_data)
    with open(r'C:\BOARDING-PROJECTS\ADMISSIONQUEST-PROJECTS\AdmissionQuest-PROJECT\frontend\public\logo.png', 'wb') as img_out:
        img_out.write(img_bytes)
    print('Successfully saved valid logo.png, size:', len(img_bytes), 'bytes')
except Exception as e:
    print('Error decoding base64:', e)
