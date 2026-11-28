import json

path = r'C:\Users\Pradnya\.gemini\antigravity\brain\45c52be7-cf72-408b-b11d-8e437fe3ae7e\.system_generated\logs\transcript_full.jsonl'
with open(path, 'r', encoding='utf-8', errors='ignore') as f:
    for line in f:
        data = json.loads(line)
        if data.get('step_index') == 0:
            print(data.get('content'))
