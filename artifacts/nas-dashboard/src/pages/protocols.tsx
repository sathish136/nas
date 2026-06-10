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
import { Settings2 } from "lucide-react";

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
  const [nfsVersion, setNfsVersion] = useState("4.1");
  const [nfsPort, setNfsPort] = useState(2049);

  const [ftpEnabled, setFtpEnabled] = useState(false);
  const [sftpEnabled, setSftpEnabled] = useState(false);
  const [ftpPort, setFtpPort] = useState(21);
  const [sftpPort, setSftpPort] = useState(22);
  const [passivePortStart, setPassivePortStart] = useState(50000);
  const [passivePortEnd, setPassivePortEnd] = useState(50100);
  const [maxConnections, setMaxConnections] = useState(50);

  useEffect(() => {
    if (smb) {
      setSmbEnabled(smb.enabled);
      setWorkgroup(smb.workgroup);
      setServerName(smb.serverName);
      setMinProtocol(smb.minProtocol);
      setMaxProtocol(smb.maxProtocol);
      setGuestEnabled(smb.guestEnabled);
    }
  }, [smb]);

  useEffect(() => {
    if (nfs) {
      setNfsEnabled(nfs.enabled);
      setNfsVersion(nfs.nfsVersion);
      setNfsPort(nfs.port);
    }
  }, [nfs]);

  useEffect(() => {
    if (ftp) {
      setFtpEnabled(ftp.ftpEnabled);
      setSftpEnabled(ftp.sftpEnabled);
      setFtpPort(ftp.ftpPort);
      setSftpPort(ftp.sftpPort);
      setPassivePortStart(ftp.passivePortStart);
      setPassivePortEnd(ftp.passivePortEnd);
      setMaxConnections(ftp.maxConnections);
    }
  }, [ftp]);

  const handleSaveSmb = () => {
    updateSmb.mutate(
      { data: { enabled: smbEnabled, workgroup, serverName, minProtocol: minProtocol as "SMB2" | "SMB3", maxProtocol: maxProtocol as "SMB2" | "SMB3", guestEnabled } },
      {
        onSuccess: () => toast({ title: "SMB settings saved" }),
        onError: (err: Error) => toast({ title: "Failed to save SMB", description: err.message, variant: "destructive" }),
      }
    );
  };

  const handleSaveNfs = () => {
    updateNfs.mutate(
      { data: { enabled: nfsEnabled, nfsVersion: nfsVersion as "3" | "4.0" | "4.1", port: Number(nfsPort) } },
      {
        onSuccess: () => toast({ title: "NFS settings saved" }),
        onError: (err: Error) => toast({ title: "Failed to save NFS", description: err.message, variant: "destructive" }),
      }
    );
  };

  const handleSaveFtp = () => {
    updateFtp.mutate(
      { data: { ftpEnabled, sftpEnabled, ftpPort: Number(ftpPort), sftpPort: Number(sftpPort), passivePortStart: Number(passivePortStart), passivePortEnd: Number(passivePortEnd), maxConnections: Number(maxConnections) } },
      {
        onSuccess: () => toast({ title: "FTP settings saved" }),
        onError: (err: Error) => toast({ title: "Failed to save FTP", description: err.message, variant: "destructive" }),
      }
    );
  };

  return (
    <div className="space-y-4">
      <PageToolbar description="Configure SMB, NFS, FTP and SFTP file sharing services." />

      <Tabs defaultValue="smb" className="w-full">
        <TabsList className="mb-2">
          <TabsTrigger value="smb">SMB / CIFS</TabsTrigger>
          <TabsTrigger value="nfs">NFS</TabsTrigger>
          <TabsTrigger value="ftp">FTP / SFTP</TabsTrigger>
        </TabsList>

        <TabsContent value="smb">
          <DataPanel title="SMB settings" icon={Settings2}>
            {smb && (
              <div className="space-y-1">
                <SettingRow
                  label="Enable SMB"
                  description="Allow Windows and Mac clients to connect via SMB."
                  control={<Switch checked={smbEnabled} onCheckedChange={setSmbEnabled} />}
                />
                <div className="grid gap-4 md:grid-cols-2 py-4">
                  <div className="space-y-1.5">
                    <Label>Workgroup</Label>
                    <Input value={workgroup} onChange={(e) => setWorkgroup(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Server name</Label>
                    <Input value={serverName} onChange={(e) => setServerName(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Min protocol</Label>
                    <Select value={minProtocol} onValueChange={setMinProtocol}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="SMB2">SMB2</SelectItem>
                        <SelectItem value="SMB3">SMB3</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Max protocol</Label>
                    <Select value={maxProtocol} onValueChange={setMaxProtocol}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="SMB2">SMB2</SelectItem>
                        <SelectItem value="SMB3">SMB3</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <SettingRow
                  label="Guest access"
                  description="Allow connections without credentials."
                  control={<Switch checked={guestEnabled} onCheckedChange={setGuestEnabled} />}
                />
                <div className="flex justify-end pt-4">
                  <Button onClick={handleSaveSmb} disabled={updateSmb.isPending}>
                    {updateSmb.isPending ? "Saving…" : "Apply"}
                  </Button>
                </div>
              </div>
            )}
          </DataPanel>
        </TabsContent>

        <TabsContent value="nfs">
          <DataPanel title="NFS settings" icon={Settings2}>
            {nfs && (
              <div className="space-y-1">
                <SettingRow
                  label="Enable NFS"
                  description="Allow Linux/Unix clients to mount shares via NFS."
                  control={<Switch checked={nfsEnabled} onCheckedChange={setNfsEnabled} />}
                />
                <div className="grid gap-4 md:grid-cols-2 py-4">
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
                  </div>
                </div>
                <div className="flex justify-end pt-4">
                  <Button onClick={handleSaveNfs} disabled={updateNfs.isPending}>
                    {updateNfs.isPending ? "Saving…" : "Apply"}
                  </Button>
                </div>
              </div>
            )}
          </DataPanel>
        </TabsContent>

        <TabsContent value="ftp">
          <DataPanel title="FTP / SFTP settings" icon={Settings2}>
            {ftp && (
              <div className="space-y-1">
                <SettingRow label="Enable FTP" control={<Switch checked={ftpEnabled} onCheckedChange={setFtpEnabled} />} />
                <SettingRow label="Enable SFTP" control={<Switch checked={sftpEnabled} onCheckedChange={setSftpEnabled} />} />
                <div className="grid gap-4 md:grid-cols-2 py-4">
                  <div className="space-y-1.5">
                    <Label>FTP port</Label>
                    <Input type="number" value={ftpPort} onChange={(e) => setFtpPort(Number(e.target.value))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>SFTP port</Label>
                    <Input type="number" value={sftpPort} onChange={(e) => setSftpPort(Number(e.target.value))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Passive port range</Label>
                    <div className="flex gap-2">
                      <Input type="number" value={passivePortStart} onChange={(e) => setPassivePortStart(Number(e.target.value))} />
                      <Input type="number" value={passivePortEnd} onChange={(e) => setPassivePortEnd(Number(e.target.value))} />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Max connections</Label>
                    <Input type="number" value={maxConnections} onChange={(e) => setMaxConnections(Number(e.target.value))} />
                  </div>
                </div>
                <div className="flex justify-end pt-4">
                  <Button onClick={handleSaveFtp} disabled={updateFtp.isPending}>
                    {updateFtp.isPending ? "Saving…" : "Apply"}
                  </Button>
                </div>
              </div>
            )}
          </DataPanel>
        </TabsContent>
      </Tabs>
    </div>
  );
}
