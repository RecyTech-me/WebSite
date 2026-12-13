"""Download the current FTPS site and encrypt its archive before deployment."""
import ftplib
import os
from pathlib import Path
import ssl
import subprocess
import tarfile
import tempfile

with tempfile.TemporaryDirectory() as temp:
    root = Path(temp) / 'site'
    root.mkdir()
    with ftplib.FTP_TLS(context=ssl.create_default_context(), timeout=60) as ftp:
        ftp.connect('plesk.librahost.fr', 21)
        ftp.login(os.environ['FTP_USERNAME'], os.environ['FTP_PASSWORD'])
        ftp.prot_p()
        def download(remote, local):
            for name, facts in ftp.mlsd(remote):
                if name in ('.', '..'):
                    continue
                if '/' in name or '\\' in name:
                    raise ValueError('Unexpected filename in backup')
                path = remote.rstrip('/') + '/' + name
                target = local / name
                if facts['type'] == 'dir':
                    target.mkdir()
                    download(path, target)
                elif facts['type'] == 'file':
                    with target.open('wb') as out:
                        ftp.retrbinary('RETR ' + path, out.write)
        download('/', root)
    if not (root / 'index.html').is_file():
        raise RuntimeError('Backup must contain the current homepage')
    archive = Path(temp) / 'site.tar.gz'
    with tarfile.open(archive, 'w:gz') as tar:
        tar.add(root, arcname='site')
    subprocess.run(['openssl', 'enc', '-aes-256-cbc', '-salt', '-pbkdf2', '-iter', '200000', '-in', str(archive), '-out', str(Path(os.environ['RUNNER_TEMP']) / 'recytech-before-deployment.tar.gz.enc'), '-pass', 'env:FTP_PASSWORD'], check=True)
print('Current site backed up and encrypted successfully')
