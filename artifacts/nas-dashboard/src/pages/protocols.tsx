import { useState, useEffect } from "react";
import { useGetSmbConfig, useGetNfsConfig, useGetFtpConfig, useUpdateSmbConfig, useUpdateNfsConfig, useUpdateFtpConfig } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

export default function Protocols() {
  const { data: smb } = useGetSmbConfig();
  const { data: nfs } = useGetNfsConfig();
  const { data: ftp } = useGetFtpConfig();

  const updateSmb = useUpdateSmbConfig();
  const updateNfs = useUpdateNfsConfig();
  const updateFtp = useUpdateFtpConfig();
  const { toast } = useToast();

  // SMB State
  const [smbEnabled, setSmbEnabled] = useState(false);
  const [workgroup, setWorkgroup] = useState("");
  const [serverName, setServerName] = useState("");
  const [minProtocol, setMinProtocol] = useState("SMB2");
  const [maxProtocol, setMaxProtocol] = useState("SMB3");
  const [guestEnabled, setGuestEnabled] = useState(false);

  // NFS State
  const [nfsEnabled, setNfsEnabled] = useState(false);
  const [nfsVersion, setNfsVersion] = useState("4.1");
  const [nfsPort, setNfsPort] = useState(2049);

  // FTP State
  const [ftpEnabled, setFtpEnabled] = useState(false);
  const [sftpEnabled, setSftpEnabled] = useState(false);
  const [ftpPort, setFtpPort] = useState(21);
  const [sftpPort, setSftpPort] = useState(22);
  const [passivePortStart, setPassivePortStart] = useState(50000);
  const [passivePortEnd, setPassivePortEnd] = useState(50100);
  const [maxConnections, setMaxConnections] = useState(50);

  // Initialize state when data loads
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
      { data: { enabled: smbEnabled, workgroup, serverName, minProtocol: minProtocol as any, maxProtocol: maxProtocol as any, guestEnabled } },
      {
        onSuccess: () => toast({ title: "SMB configuration saved" }),
        onError: (err: any) => toast({ title: "Failed to save SMB config", description: err.message, variant: "destructive" })
      }
    );
  };

  const handleSaveNfs = () => {
    updateNfs.mutate(
      { data: { enabled: nfsEnabled, nfsVersion: nfsVersion as any, port: Number(nfsPort) } },
      {
        onSuccess: () => toast({ title: "NFS configuration saved" }),
        onError: (err: any) => toast({ title: "Failed to save NFS config", description: err.message, variant: "destructive" })
      }
    );
  };

  const handleSaveFtp = () => {
    updateFtp.mutate(
      { data: { ftpEnabled, sftpEnabled, ftpPort: Number(ftpPort), sftpPort: Number(sftpPort), passivePortStart: Number(passivePortStart), passivePortEnd: Number(passivePortEnd), maxConnections: Number(maxConnections) } },
      {
        onSuccess: () => toast({ title: "FTP configuration saved" }),
        onError: (err: any) => toast({ title: "Failed to save FTP config", description: err.message, variant: "destructive" })
      }
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Protocol Settings</h1>
        <p className="text-muted-foreground text-sm mt-1">Configure global file sharing protocols.</p>
      </div>

      <Tabs defaultValue="smb" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="smb">SMB / CIFS</TabsTrigger>
          <TabsTrigger value="nfs">NFS</TabsTrigger>
          <TabsTrigger value="ftp">FTP / SFTP</TabsTrigger>
        </TabsList>
        
        <TabsContent value="smb">
          <Card>
            <CardHeader>
              <CardTitle>SMB Settings</CardTitle>
              <CardDescription>Windows file sharing configuration</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {smb && (
                <>
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Enable SMB Service</Label>
                      <p className="text-sm text-muted-foreground">Allow clients to connect via SMB.</p>
                    </div>
                    <Switch checked={smbEnabled} onCheckedChange={setSmbEnabled} />
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Workgroup</Label>
                      <Input value={workgroup} onChange={(e) => setWorkgroup(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label>Server Name</Label>
                      <Input value={serverName} onChange={(e) => setServerName(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label>Min Protocol</Label>
                      <Select value={minProtocol} onValueChange={setMinProtocol}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="SMB2">SMB2</SelectItem>
                          <SelectItem value="SMB3">SMB3</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Max Protocol</Label>
                      <Select value={maxProtocol} onValueChange={setMaxProtocol}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="SMB2">SMB2</SelectItem>
                          <SelectItem value="SMB3">SMB3</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Enable Guest Access</Label>
                      <p className="text-sm text-muted-foreground">Allow connections without credentials.</p>
                    </div>
                    <Switch checked={guestEnabled} onCheckedChange={setGuestEnabled} />
                  </div>
                  <div className="pt-4 border-t flex justify-end">
                    <Button onClick={handleSaveSmb} disabled={updateSmb.isPending}>
                      {updateSmb.isPending ? "Saving..." : "Save Changes"}
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="nfs">
          <Card>
            <CardHeader>
              <CardTitle>NFS Settings</CardTitle>
              <CardDescription>Unix/Linux file sharing configuration</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {nfs && (
                <>
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Enable NFS Service</Label>
                      <p className="text-sm text-muted-foreground">Allow clients to connect via NFS.</p>
                    </div>
                    <Switch checked={nfsEnabled} onCheckedChange={setNfsEnabled} />
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label>NFS Version</Label>
                      <Select value={nfsVersion} onValueChange={setNfsVersion}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="3">NFSv3</SelectItem>
                          <SelectItem value="4.0">NFSv4.0</SelectItem>
                          <SelectItem value="4.1">NFSv4.1</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Port</Label>
                      <Input type="number" value={nfsPort} onChange={(e) => setNfsPort(Number(e.target.value))} />
                    </div>
                  </div>
                  <div className="pt-4 border-t flex justify-end">
                    <Button onClick={handleSaveNfs} disabled={updateNfs.isPending}>
                      {updateNfs.isPending ? "Saving..." : "Save Changes"}
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ftp">
          <Card>
            <CardHeader>
              <CardTitle>FTP Settings</CardTitle>
              <CardDescription>File Transfer Protocol configuration</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {ftp && (
                <>
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Enable FTP Service</Label>
                      <p className="text-sm text-muted-foreground">Allow connections via standard FTP.</p>
                    </div>
                    <Switch checked={ftpEnabled} onCheckedChange={setFtpEnabled} />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Enable SFTP Service</Label>
                      <p className="text-sm text-muted-foreground">Secure FTP over SSH.</p>
                    </div>
                    <Switch checked={sftpEnabled} onCheckedChange={setSftpEnabled} />
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label>FTP Port</Label>
                      <Input type="number" value={ftpPort} onChange={(e) => setFtpPort(Number(e.target.value))} />
                    </div>
                    <div className="space-y-2">
                      <Label>SFTP Port</Label>
                      <Input type="number" value={sftpPort} onChange={(e) => setSftpPort(Number(e.target.value))} />
                    </div>
                    <div className="space-y-2 flex gap-2">
                      <div className="flex-1">
                        <Label>Passive Port Start</Label>
                        <Input type="number" value={passivePortStart} onChange={(e) => setPassivePortStart(Number(e.target.value))} />
                      </div>
                      <div className="flex-1">
                        <Label>End</Label>
                        <Input type="number" value={passivePortEnd} onChange={(e) => setPassivePortEnd(Number(e.target.value))} />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Max Connections</Label>
                      <Input type="number" value={maxConnections} onChange={(e) => setMaxConnections(Number(e.target.value))} />
                    </div>
                  </div>
                  <div className="pt-4 border-t flex justify-end">
                    <Button onClick={handleSaveFtp} disabled={updateFtp.isPending}>
                      {updateFtp.isPending ? "Saving..." : "Save Changes"}
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
