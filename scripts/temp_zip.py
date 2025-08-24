
import zipfile
import os

with zipfile.ZipFile('feedback-platform-teams-app.zip', 'w') as zipf:
    zipf.write('teams/manifest.json', 'manifest.json')
    zipf.write('teams/icon-color.png', 'icon-color.png')
    zipf.write('teams/icon-outline.png', 'icon-outline.png')
print('ZIP created successfully')
