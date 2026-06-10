import { Router } from "express";
import { db } from "@workspace/db";
import { networkInterfacesTable } from "@workspace/db";

const router = Router();

router.get("/interfaces", async (req, res) => {
  try {
    const ifaces = await db.select().from(networkInterfacesTable).orderBy(networkInterfacesTable.id);
    // Simulate fluctuating rx/tx bytes
    res.json(ifaces.map(i => ({
      ...i,
      rxBytes: i.rxBytes + Math.floor(Math.random() * 1_000_000),
      txBytes: i.txBytes + Math.floor(Math.random() * 500_000),
    })));
  } catch (err) {
    req.log.error({ err }, "Failed to list network interfaces");
    res.status(500).json({ error: "Failed to list network interfaces" });
  }
});

export default router;
