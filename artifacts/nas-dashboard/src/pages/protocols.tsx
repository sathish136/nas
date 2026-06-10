import { useState, useEffect } from "react";
import { useGetSmbConfig, useGetNfsConfig, useGetFtpConfig, useUpdateSmbConfig, useUpdateNfsConfig, useUpdateFtpConfig } from "@workspace/api-client-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { PageToolbar, DataPanel, SettingRow } from "@/components/wac";
import { Settings2, Network, HardDrive, Wifi } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function Protocols() {
  const { data: smb } = useGetSmbConfig();
  const { data: nfs } = useGetNfsConfig();
  const { data: ftp } = useGetFtpConfig();

  const updateSmb = useUpdateSmbConfig();
  const updateNfs = useUpdateNfsConfig();
  const updateFtp = useUpdateFtpConfig();
  const { toast } = useToast();

  const [smbEnabled, setSmbEnabled] = useState(false);
  const [workgroup, setWorkgroup] = useState("");
  const [serverName, setServerName] = useState("");
  const [minProtocol, setMinProtocol] = useState("SMB2");
  const [maxProtocol, setMaxProtocol] = useState("SMB3");
  const [guestEnabled, setGuestEnabled] = useState(false);

  const [nfsEnabled, setNfsEnabled] = useState(false);
  const [nfsVersion, setNfsVersion] = useState("nfs41");
  const [nfsPort, setNfsPort] = useState(2049);

  const [ftpEnabled, setFtpEnabled] = useState(false);
  const [sftpEnabled, setSftpEnabled] = useState(false);
  const [ftpPort, setFtpPort] = useState(21);
  const [sftpPort, setSftpPort] = useState(22);
  const [passivePortStart, setPassivePortStart] = useState(50000);
  const [passivePortEnd, setPassivePortEnd] = useState(50100);
  const [maxConnections, setMaxConnections] = useState(50);

  useEffect(() => {
    if (smb) { setSmbEnabled(smb.enabled); setWorkgroup(smb.workgroup); setServerName(smb.serverName); setMinProtocol(smb.minProtocol); setMaxProtocol(smb.maxProtocol); setGuestEnabled(smb.guestEnabled); }
  }, [smb]);
  useEffect(() => {
    if (nfs) { setNfsEnabled(nfs.enabled); setNfsVersion(nfs.nfsVersion); setNfsPort(nfs.port); }
  }, [nfs]);
  useEffect(() => {
    if (ftp) { setFtpEnabled(ftp.ftpEnabled); setSftpEnabled(ftp.sftpEnabled); setFtpPort(ftp.ftpPort); setSftpPort(ftp.sftpPort); setPassivePortStart(ftp.passivePortStart); setPassivePortEnd(ftp.passivePortEnd); setMaxConnections(ftp.maxConnections); }
  }, [ftp]);

  const handleSaveSmb = () => {
    updateSmb.mutate(
      { data: { enabled: smbEnabled, workgroup, serverName, minProtocol: minProtocol as "SMB2" | "SMB3", maxProtocol: maxProtocol as "SMB2" | "SMB3", guestEnabled } },
      { onSuccess: () => toast({ title: "SMB settings saved" }), onError: (err: Error) => toast({ title: "Failed to save SMB", description: err.message, variant: "destructive" }) }
    );
  };
  const handleSaveNfs = () => {
    updateNfs.mutate(
      { data: { enabled: nfsEnabled, nfsVersion: nfsVersion as "nfs3" | "nfs4" | "nfs41", port: Number(nfsPort) } },
      { onSuccess: () => toast({ title: "NFS settings saved" }), onError: (err: Error) => toast({ title: "Failed to save NFS", description: err.message, variant: "destructive" }) }
    );
  };
  const handleSaveFtp = () => {
    updateFtp.mutate(
      { data: { ftpEnabled, sftpEnabled, ftpPort: Number(ftpPort), sftpPort: Number(sftpPort), passivePortStart: Number(passivePortStart), passivePortEnd: Number(passivePortEnd), maxConnections: Number(maxConnections) } },
      { onSuccess: () => toast({ title: "FTP/SFTP settings saved" }), onError: (err: Error) => toast({ title: "Failed to save FTP", description: err.message, variant: "destructive" }) }
    );
  };

  function ServiceHeader({ enabled, label, description }: { enabled: boolean; label: string; description: string }) {
    return (
      <div className="flex items-center gap-3 p-4 rounded-xl border border-border bg-muted/30 mb-4">
        <div className={`h-2 w-2 rounded-full ${enabled ? "bg-emerald-500" : "bg-slate-400"}`} />
        <div>
          <div className="text-[13px] font-semibold text-foreground">{label}</div>
          <div className="text-[11px] text-muted-foreground">{description}</div>
        </div>
        <Badge variant={enabled ? "success" : "secondary"} className="ml-auto text-[10px]">
          {enabled ? "Running" : "Stopped"}
        </Badge>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageToolbar description="Configure SMB, NFS, FTP and SFTP file sharing service settings." />

      <Tabs defaultValue="smb" className="w-full">
        <TabsList className="mb-4 h-10">
          <TabsTrigger value="smb" className="flex items-center gap-1.5">
            <Network className="h-3.5 w-3.5" />SMB / CIFS
          </TabsTrigger>
          <TabsTrigger value="nfs" className="flex items-center gap-1.5">
            <HardDrive className="h-3.5 w-3.5" />NFS
          </TabsTrigger>
          <TabsTrigger value="ftp" className="flex items-center gap-1.5">
            <Wifi className="h-3.5 w-3.5" />FTP / SFTP
          </TabsTrigger>
        </TabsList>

        <TabsContent value="smb">
          <DataPanel title="SMB / CIFS settings" icon={Settings2}>
            {smb ? (
              <div>
                <ServiceHeader
                  enabled={smbEnabled}
                  label="Server Message Block (SMB)"
                  description="Allows Windows, macOS, and Linux clients to connect and access shared folders."
                />
                <SettingRow
                  label="Enable SMB service"
                  description="Start the SMB server and allow client connections."
                  control={<Switch checked={smbEnabled} onCheckedChange={setSmbEnabled} />}
                />
                <div className="grid gap-4 sm:grid-cols-2 py-4">
                  {[
                    { label: "Workgroup", value: workgroup, onChange: setWorkgroup, placeholder: "WORKGROUP" },
                    { label: "Server name", value: serverName, onChange: setServerName, placeholder: "NAS-SERVER" },
                  ].map(({ label, value, onChange, placeholder }) => (
                    <div key={label} className="space-y-1.5">
                      <Label>{label}</Label>
                      <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
                    </div>
                  ))}
                  <div className="space-y-1.5">
                    <Label>Minimum protocol</Label>
                    <Select value={minProtocol} onValueChange={setMinProtocol}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="SMB2">SMB2</SelectItem><SelectItem value="SMB3">SMB3</SelectItem></SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Maximum protocol</Label>
                    <Select value={maxProtocol} onValueChange={setMaxProtocol}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="SMB2">SMB2</SelectItem><SelectItem value="SMB3">SMB3</SelectItem></SelectContent>
                    </Select>
                  </div>
                </div>
                <SettingRow label="Allow guest access" description="Permit connections without credentials." control={<Switch checked={guestEnabled} onCheckedChange={setGuestEnabled} />} />
                <div className="flex justify-end pt-4">
                  <Button onClick={handleSaveSmb} disabled={updateSmb.isPending}>{updateSmb.isPending ? "Saving…" : "Apply changes"}</Button>
                </div>
              </div>
            ) : (
              <p className="text-[13px] text-muted-foreground py-6 text-center">Loading SMB settings…</p>
            )}
          </DataPanel>
        </TabsContent>

        <TabsContent value="nfs">
          <DataPanel title="NFS settings" icon={Settings2}>
            {nfs ? (
              <div>
                <ServiceHeader
                  enabled={nfsEnabled}
                  label="Network File System (NFS)"
                  description="Allows Linux and Unix clients to mount and access shared directories."
                />
                <SettingRow label="Enable NFS service" description="Start the NFS daemon and allow client mounts." control={<Switch checked={nfsEnabled} onCheckedChange={setNfsEnabled} />} />
                <div className="grid gap-4 sm:grid-cols-2 py-4">
                  <div className="space-y-1.5">
                    <Label>NFS version</Label>
                    <Select value={nfsVersion} onValueChange={setNfsVersion}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="3">NFSv3</SelectItem>
                        <SelectItem value="4.0">NFSv4.0</SelectItem>
                        <SelectItem value="4.1">NFSv4.1</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Port</Label>
                    <Input type="number" value={nfsPort} onChange={(e) => setNfsPort(Number(e.target.value))} />
                    <p className="text-[11px] text-muted-foreground">Default: 2049</p>
                  </div>
                </div>
                <div className="flex justify-end pt-4">
                  <Button onClick={handleSaveNfs} disabled={updateNfs.isPending}>{updateNfs.isPending ? "Saving…" : "Apply changes"}</Button>
                </div>
              </div>
            ) : (
              <p className="text-[13px] text-muted-foreground py-6 text-center">Loading NFS settings…</p>
            )}
          </DataPanel>
        </TabsContent>

        <TabsContent value="ftp">
          <DataPanel title="FTP / SFTP settings" icon={Settings2}>
            {ftp ? (
              <div className="space-y-1">
                <SettingRow
                  label="Enable FTP"
                  description="Plain FTP file transfer service."
                  control={<Switch checked={ftpEnabled} onCheckedChange={setFtpEnabled} />}
                />
                <SettingRow
                  label="Enable SFTP"
                  description="Secure file transfer via SSH."
                  control={<Switch checked={sftpEnabled} onCheckedChange={setSftpEnabled} />}
                />
                <div className="grid gap-4 sm:grid-cols-2 py-4">
                  {[
                    { label: "FTP port", value: ftpPort, onChange: setFtpPort, hint: "Default: 21" },
                    { label: "SFTP port", value: sftpPort, onChange: setSftpPort, hint: "Default: 22" },
                    { label: "Max connections", value: maxConnections, onChange: setMaxConnections, hint: "Concurrent clients" },
                  ].map(({ label, value, onChange, hint }) => (
                    <div key={label} className="space-y-1.5">
                      <Label>{label}</Label>
                      <Input type="number" value={value} onChange={(e) => onChange(Number(e.target.value))} />
                      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
                    </div>
                  ))}
                  <div className="space-y-1.5">
                    <Label>Passive port range</Label>
                    <div className="flex items-center gap-2">
                      <Input type="number" value={passivePortStart} onChange={(e) => setPassivePortStart(Number(e.target.value))} className="flex-1" />
                      <span className="text-muted-foreground text-[13px]">—</span>
                      <Input type="number" value={passivePortEnd} onChange={(e) => setPassivePortEnd(Number(e.target.value))} className="flex-1" />
                    </div>
                  </div>
                </div>
                <div className="flex justify-end pt-4">
                  <Button onClick={handleSaveFtp} disabled={updateFtp.isPending}>{updateFtp.isPending ? "Saving…" : "Apply changes"}</Button>
                </div>
              </div>
            ) : (
              <p className="text-[13px] text-muted-foreground py-6 text-center">Loading FTP settings…</p>
            )}
          </DataPanel>
        </TabsContent>
      </Tabs>
    </div>
  );
}
