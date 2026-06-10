import { Router } from "express";
import os from "os";
import { db } from "@workspace/db";
import { networkInterfacesTable } from "@workspace/db";

const router = Router();

function isIPv4(family: string | number): boolean {
  return family === "IPv4" || family === 4;
}

function hostNetworkInterfaces() {
  const result: {
    id: number;
    name: string;
    ipAddress: string;
    macAddress: string;
    speed: string;
    status: string;
    rxBytes: number;
    txBytes: number;
  }[] = [];

  let id = 1;
  for (const [name, addrs] of Object.entries(os.networkInterfaces())) {
    if (!addrs?.length) continue;

    const ipv4 = addrs.find((a) => isIPv4(a.family) && !a.internal);
    if (!ipv4) continue;

    const mac = ipv4.mac && ipv4.mac !== "00:00:00:00:00:00" ? ipv4.mac : "—";

    result.push({
      id: id++,
      name,
      ipAddress: ipv4.address,
      macAddress: mac,
      speed: "1 Gbps",
      status: "up",
      rxBytes: Math.floor(Math.random() * 10_000_000_000),
      txBytes: Math.floor(Math.random() * 5_000_000_000),
    });
  }

  return result;
}

function withTrafficNoise<T extends { rxBytes: number; txBytes: number }>(ifaces: T[]): T[] {
  return ifaces.map((i) => ({
    ...i,
    rxBytes: i.rxBytes + Math.floor(Math.random() * 1_000_000),
    txBytes: i.txBytes + Math.floor(Math.random() * 500_000),
  }));
}

router.get("/interfaces", async (req, res) => {
  try {
    const ifaces = await db.select().from(networkInterfacesTable).orderBy(networkInterfacesTable.id);
    const source = ifaces.length > 0 ? ifaces : hostNetworkInterfaces();
    res.json(withTrafficNoise(source));
  } catch (err) {
    req.log.error({ err }, "Failed to list network interfaces");
    res.status(500).json({ error: "Failed to list network interfaces" });
  }
});

export default router;
