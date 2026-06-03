import os

frontend_dir = 'd:/new_project_cogniflow/cogniflow/frontend/src'
for root, _, files in os.walk(frontend_dir):
    for f in files:
        if f.endswith('.jsx') or f.endswith('.js'):
            filepath = os.path.join(root, f)
            with open(filepath, 'r', encoding='utf-8') as file:
                lines = file.readlines()
                for i, line in enumerate(lines):
                    # Check for literal $ not followed by { (so not a template literal injection)
                    if '$' in line and '${' not in line:
                        print(f"{filepath} L{i+1}: {line.strip()}")
