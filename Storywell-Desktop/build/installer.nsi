Unicode true
Target amd64-unicode
RequestExecutionLevel user
SetCompressor zlib
Name "Storywell"
OutFile "Storywell-Setup-1.1.0-x64.exe"
InstallDir "$LOCALAPPDATA\Programs\Storywell"
Icon "storywell.ico"
UninstallIcon "storywell.ico"
BrandingText "Storywell 1.1.0"
VIProductVersion "1.1.0.0"
VIAddVersionKey "ProductName" "Storywell"
VIAddVersionKey "FileDescription" "Storywell Setup"
VIAddVersionKey "FileVersion" "1.1.0"
VIAddVersionKey "LegalCopyright" "Includes Electron and Chromium. See bundled licenses."
!include "MUI2.nsh"
!define MUI_ICON "storywell.ico"
!define MUI_UNICON "storywell.ico"
!define MUI_WELCOMEPAGE_TITLE "Install Storywell"
!define MUI_WELCOMEPAGE_TEXT "Outline scenes, clip note cards and draft your story offline.$\r$\n$\r$\nSetup installs Storywell for your Windows account. Close any running copy before continuing. Your writing stays in your profile when you uninstall."
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\Storywell.exe"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_UNPAGE_FINISH
!insertmacro MUI_LANGUAGE "English"
!define UNKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\Storywell"
Section "Storywell"
  SetShellVarContext current
  SetOutPath "$INSTDIR"
  File /r /x electron.exe "win\*.*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortCut "$SMPROGRAMS\Storywell.lnk" "$INSTDIR\Storywell.exe"
  CreateShortCut "$DESKTOP\Storywell.lnk" "$INSTDIR\Storywell.exe"
  WriteRegStr HKCU "${UNKEY}" "DisplayName" "Storywell"
  WriteRegStr HKCU "${UNKEY}" "DisplayVersion" "1.1.0"
  WriteRegStr HKCU "${UNKEY}" "DisplayIcon" "$INSTDIR\Storywell.exe"
  WriteRegStr HKCU "${UNKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNKEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${UNKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNKEY}" "NoRepair" 1
SectionEnd
Section "Uninstall"
  SetShellVarContext current
  Delete "$SMPROGRAMS\Storywell.lnk"
  Delete "$DESKTOP\Storywell.lnk"
  DeleteRegKey HKCU "${UNKEY}"
  !include "remove-files.nsh"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd
