import express from "express";
import cors from "cors";
import { PrivyClient } from "@privy-io/node";
import dotenv from "dotenv";
import fs from "fs";

dotenv.config();

const privy = new PrivyClient({
  appId: process.env.PRIVY_APP_ID,
  appSecret: process.env.PRIVY_APP_SECRET,
});

const app = express();
app.use(cors());
app.use(express.json());

const WALLET_FILE = "./wallet.json";

function loadWallet() {
  if (fs.existsSync(WALLET_FILE)) {
    return JSON.parse(fs.readFileSync(WALLET_FILE, "utf8"));
  }
  return null;
}

function saveWallet(wallet) {
  fs.writeFileSync(WALLET_FILE, JSON.stringify(wallet));
}

app.post("/api/wallet/starknet", async (req, res) => {
  try {
    let storedWallet = loadWallet();
    if (storedWallet) {
      return res.json({ wallet: storedWallet });
    }

    const wallet = await privy.wallets().create({
      chain_type: "starknet",
    });

    storedWallet = {
      id: wallet.id,
      address: wallet.address,
      publicKey: wallet.public_key,
    };

    saveWallet(storedWallet);
    res.json({ wallet: storedWallet });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/wallet/sign", async (req, res) => {
  const { walletId, hash } = req.body;
  try {
    const result = await privy.wallets().rawSign(walletId, {
      params: { hash },
    });
    res.json({ signature: result.signature });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(process.env.PORT, () => {
  console.log(`Backend running on http://localhost:${process.env.PORT}`);
});