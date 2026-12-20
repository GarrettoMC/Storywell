// Offline update for the per-user Windows installation of Storywell Desktop 1.1.0.
// Build with Build-TutorialUpdate.ps1. No network access or administrator rights required.
using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Security.Cryptography;
using System.Collections.Generic;
using System.Windows.Forms;
[assembly: AssemblyTitle("Storywell Tutorial Update")]
[assembly: AssemblyProduct("Storywell Desktop")]
[assembly: AssemblyVersion("1.1.0.1")]
class TutorialUpdate {
    const string Title = "Storywell Desktop 1.1.0";
    static readonly Dictionary<string,string[]> Originals = new Dictionary<string,string[]>{
        {"Storywell-Walkthrough.html",new[]{ "FC6D533AE0D99F4DDA2929F74FCFD50972FD635E7955C44C4ED7CC65CB9DFD05" }},
        {"style.css",new[]{ "17BC8187B09EE81D8CF8810C1C16C402353F8AF51833D3C0D86A02BDC3CF412F" }},
        {"app.js",new[]{ "F78BECBCB69B4A85C93C88CDC62A44F77D5EE694EBA890556BEFD5F5F4CFC537" }},
        {"index.html",new[]{ "6C78781C96517E4275B8C561355D0EB3B8E4F372FC4691CC3CAB05AFC1556944" }},
        {"main.cjs",new[]{ "64E9B3A92FAA9FCF3BC33638F0B13884D76B9C7A409549BAC13E74E893B210D2",
                         "41B2386F9EAC9FCDD082DB239D26CE2A20F131387A654791B961B40C81FDA833" }}
    };
    static string Hash(byte[] b) {
        using (var sha=SHA256.Create()) return BitConverter.ToString(sha.ComputeHash(b)).Replace("-","");
    }
    static byte[] Resource(string name) {
        using(var s=Assembly.GetExecutingAssembly().GetManifestResourceStream(name))
        using(var buffer=new MemoryStream()) {
            if(s==null)throw new InvalidDataException("Missing update file "+name);
            s.CopyTo(buffer);
            return buffer.ToArray();
        }
    }
    static void CheckClosed(){
        if(Process.GetProcessesByName("Storywell").Length>0)
            throw new InvalidOperationException("Save your writing and close Storywell, then run this update again.");
    }
    internal static string Update(string root, Action checkClosed) {
        checkClosed();
        string app=Path.Combine(root,"resources","app");
        string pkg=Path.Combine(app,"package.json");
        if(!File.Exists(Path.Combine(root,"Storywell.exe")) || !File.Exists(pkg) ||
           Hash(File.ReadAllBytes(pkg))!="7AA19EEF2FB80588D5353CD2AB471F5B66B024F41AFA6EC5473BBFBFD8BE9E8A")
            throw new InvalidOperationException("This updater needs the original Storywell 1.1.0 installation in "+root);
        var files=new Dictionary<string,byte[]>();
        var before=new Dictionary<string,string>();
        foreach(var item in Originals) {
            string path=Path.Combine(app,item.Key);
            byte[] content=Resource(item.Key);
            if(File.Exists(path)) {
                string current=Hash(File.ReadAllBytes(path));
                if(current==Hash(content)) continue;
                if(Array.IndexOf(item.Value,current)<0)
                    throw new InvalidOperationException("The installed "+item.Key+" differs from the expected version. No files were changed.");
                before.Add(item.Key,current);
            } else if(item.Key!="Storywell-Walkthrough.html") {
                throw new FileNotFoundException("Missing application file "+item.Key);
            }
            files.Add(item.Key,content);
        }
        if(files.Count==0)return "The in-app tutorial is already installed.";
        string backup=Path.Combine(root,"Tutorial backup "+DateTime.Now.ToString("yyyyMMdd-HHmmss-fff"));
        Directory.CreateDirectory(backup);
        string stage=Path.Combine(backup,"staging");
        Directory.CreateDirectory(stage);
        var changed=new Stack<string>();
        try {
            foreach(var item in files) {
                string name=item.Key;
                if(before.ContainsKey(name)){
                    string old=Path.Combine(backup,name);
                    File.Copy(Path.Combine(app,name),old);
                    if(Hash(File.ReadAllBytes(old))!=before[name])throw new IOException("Backup verification failed for "+name);
                }
                string staged=Path.Combine(stage,name);
                File.WriteAllBytes(staged,item.Value);
                if(Hash(File.ReadAllBytes(staged))!=Hash(item.Value))throw new IOException("Could not stage "+name);
            }
            checkClosed();
            foreach(var item in files) {
                string name=item.Key, dest=Path.Combine(app,name), staged=Path.Combine(stage,name);
                if(before.ContainsKey(name)){
                    if(Hash(File.ReadAllBytes(dest))!=before[name]) throw new IOException(name+" changed during the update.");
                    File.Replace(staged,dest,null);
                } else File.Move(staged,dest);
                changed.Push(name);
                if(Hash(File.ReadAllBytes(dest))!=Hash(item.Value))throw new IOException("Could not verify "+name);
            }
            Directory.Delete(stage);
            return "Tutorial installed. Open Storywell and click Tutorial or press F2.\n\nOriginal application files saved in\n"+backup;
        } catch(Exception ex) {
            bool ok=true;
            foreach(string name in changed){
                try {
                    string dest=Path.Combine(app,name);
                    if(before.ContainsKey(name))File.Copy(Path.Combine(backup,name),dest,true);
                    else File.Delete(dest);
                }catch{ok=false;}
            }
            throw new IOException(ex.Message+"\n\n"+(ok?"The original application files are in place.":"Recovery incomplete. Restore your application files from "+backup));
        }
    }
    [STAThread]
    static void Main() {
        Application.EnableVisualStyles();
        try{
            string root=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Programs","Storywell");
            CheckClosed();
            if(MessageBox.Show("Add the 66-slide tutorial to Storywell?\n\nThis updates the application files and keeps a backup. Your writing stays in place.",Title,MessageBoxButtons.OKCancel,MessageBoxIcon.Information)!=DialogResult.OK)return;
            MessageBox.Show(Update(root,CheckClosed),Title,MessageBoxButtons.OK,MessageBoxIcon.Information);
        } catch(Exception e){MessageBox.Show(e.Message,Title,MessageBoxButtons.OK,MessageBoxIcon.Warning);}
    }
}
