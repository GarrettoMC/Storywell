param([string]$AppPath = "$PSScriptRoot\..\app", [string]$Output = "$PSScriptRoot\Storywell-Tutorial-Update.exe")
$ErrorActionPreference = 'Stop'
$compiler = "$env:windir\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
$files = 'main.cjs','app.js','style.css','index.html','Storywell-Walkthrough.html'
$resources = foreach ($name in $files) {
    $source = (Resolve-Path -LiteralPath (Join-Path $AppPath $name)).Path
    "/resource:$source,$name"
}
& $compiler /nologo /target:winexe /platform:x64 /optimize+ /reference:System.Windows.Forms.dll "/out:$Output" @resources "$PSScriptRoot\TutorialUpdate.cs"
if ($LASTEXITCODE -ne 0) {throw 'The Windows tutorial update could not be built.'}
