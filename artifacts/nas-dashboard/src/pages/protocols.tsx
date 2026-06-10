import { useGetSmbConfig, useGetNfsConfig, useGetFtpConfig } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

export default function Protocols() {
  const { data: smb } = useGetSmbConfig();
  const { data: nfs } = useGetNfsConfig();
  const { data: ftp } = useGetFtpConfig();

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
                    <Switch checked={smb.enabled} />
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Workgroup</Label>
                      <Input defaultValue={smb.workgroup} readOnly />
                    </div>
                    <div className="space-y-2">
                      <Label>Server Name</Label>
                      <Input defaultValue={smb.serverName} readOnly />
                    </div>
                    <div className="space-y-2">
                      <Label>Min Protocol</Label>
                      <Input defaultValue={smb.minProtocol} readOnly />
                    </div>
                    <div className="space-y-2">
                      <Label>Max Protocol</Label>
                      <Input defaultValue={smb.maxProtocol} readOnly />
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Enable Guest Access</Label>
                      <p className="text-sm text-muted-foreground">Allow connections without credentials.</p>
                    </div>
                    <Switch checked={smb.guestEnabled} />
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
                    <Switch checked={nfs.enabled} />
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label>NFS Version</Label>
                      <Input defaultValue={nfs.nfsVersion} readOnly />
                    </div>
                    <div className="space-y-2">
                      <Label>Port</Label>
                      <Input defaultValue={nfs.port} readOnly />
                    </div>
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
                    <Switch checked={ftp.ftpEnabled} />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Enable SFTP Service</Label>
                      <p className="text-sm text-muted-foreground">Secure FTP over SSH.</p>
                    </div>
                    <Switch checked={ftp.sftpEnabled} />
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label>FTP Port</Label>
                      <Input defaultValue={ftp.ftpPort} readOnly />
                    </div>
                    <div className="space-y-2">
                      <Label>SFTP Port</Label>
                      <Input defaultValue={ftp.sftpPort} readOnly />
                    </div>
                    <div className="space-y-2">
                      <Label>Passive Port Range</Label>
                      <Input defaultValue={`${ftp.passivePortStart} - ${ftp.passivePortEnd}`} readOnly />
                    </div>
                    <div className="space-y-2">
                      <Label>Max Connections</Label>
                      <Input defaultValue={ftp.maxConnections} readOnly />
                    </div>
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