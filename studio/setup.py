"""Build the per-user Windows installer from the packaged Windows app."""
from pathlib import Path
import json, os, subprocess, hashlib
root = Path(__file__).resolve().parent
ver=json.loads((root/'package.json').read_text('utf-8'))['version']
out=root/'out'/ver
folder=out/'Codex Studio-win32-x64'
assert (folder/'Codex Studio.exe').is_file()
files=list(folder.rglob('*'))
assert all('"' not in x.name and '$' not in x.name for x in files)
manifest='\n'.join('  Delete "$INSTDIR\\'+str(p.relative_to(folder))+'"' for p in files if p.is_file())
manifest+='\n'+'\n'.join('  RMDir "$INSTDIR\\'+str(p.relative_to(folder))+'"' for p in sorted(files,reverse=True) if p.is_dir())
name='Codex-Studio-'+ver+'-Setup-x64.exe'
source=r'''
Unicode true
!include "MUI2.nsh"
!define MUI_ICON "..\..\studio.ico"
!define MUI_UNICON "..\..\studio.ico"
!define APP "Codex Studio"
!define DIR "$LOCALAPPDATA\Programs\Codex Studio\@VER@"
!define REG "Software\Microsoft\Windows\CurrentVersion\Uninstall\CodexStudio-@VER@"
Name "Codex Studio @VER@"
VIProductVersion "@VER@.0"
VIAddVersionKey /LANG=1033 "ProductName" "Codex Studio"
VIAddVersionKey /LANG=1033 "ProductVersion" "@VER@"
VIAddVersionKey /LANG=1033 "FileVersion" "@VER@"
VIAddVersionKey /LANG=1033 "FileDescription" "Codex Studio Setup"
VIAddVersionKey /LANG=1033 "LegalCopyright" "Copyright (c) Codex Studio contributors"
OutFile "@NAME@"
InstallDir "$LOCALAPPDATA\Programs\Codex Studio\@VER@"
RequestExecutionLevel user
SetCompressor /FINAL zlib
BrandingText "Codex Studio  /  Independent desktop client"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TEXT "Install Codex Studio for your Windows account. This independent client uses your existing Codex CLI. Close any running copy of Codex Studio @VER@ first.$\r$\n$\r$\nYour official Codex installation stays in place."
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\Codex Studio.exe"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
Section
  SetShellVarContext current
  SetOutPath "$INSTDIR"
  File /r "Codex Studio-win32-x64\*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  IfSilent done
  CreateShortcut "$SMPROGRAMS\Codex Studio @VER@.lnk" "$INSTDIR\Codex Studio.exe"
  CreateShortcut "$DESKTOP\Codex Studio @VER@.lnk" "$INSTDIR\Codex Studio.exe"
  WriteRegStr HKCU "${REG}" "DisplayName" "Codex Studio @VER@"
  WriteRegStr HKCU "${REG}" "DisplayVersion" "@VER@"
  WriteRegStr HKCU "${REG}" "DisplayIcon" "$INSTDIR\Codex Studio.exe"
  WriteRegStr HKCU "${REG}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  done:
SectionEnd
Section "Uninstall"
  SetShellVarContext current
  StrCmp "$INSTDIR" "${DIR}" 0 files
  Delete "$SMPROGRAMS\Codex Studio @VER@.lnk"
  Delete "$DESKTOP\Codex Studio @VER@.lnk"
  DeleteRegKey HKCU "${REG}"
  files:
@MANIFEST@
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd
'''.replace('@VER@',ver).replace('@NAME@',name).replace('@MANIFEST@',manifest)
(out/'setup.nsi').write_text(source,encoding='utf-8-sig')
subprocess.run([os.environ.get('MAKENSIS','makensis.exe'),'/V2','setup.nsi'],cwd=out,check=True)
with (out/name).open('rb') as binary:
    print(name,hashlib.file_digest(binary,'sha256').hexdigest())
