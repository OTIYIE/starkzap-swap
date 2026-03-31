import { useState } from "react";
import { usePrivy } from "@privy-io/react-auth";

const AVNU_API = "https://sepolia.api.avnu.fi";
const STRK = "0x04718f5a0fc34cc1af16a1cdee98ffb20c31f5cd61d6ab07201858f4287c938d";
const ETH = "0x049d36570d4e46f48e99674bd3fcc84644ddd6b96f7c741b1562b82f9e004dc7";

export default function App() {
  const { ready, authenticated, login, logout } = usePrivy();
  const [address, setAddress] = useState("");
  const [amount, setAmount] = useState("");
  const [quote, setQuote] = useState(null);
  const [quoteData, setQuoteData] = useState(null);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [walletReady, setWalletReady] = useState(false);

  async function connectWallet() {
    setLoading(true);
    setStatus("Connecting wallet...");
    try {
      const starknet = window.starknet;
      if (!starknet) {
        setStatus("Please install Argent X wallet");
        setLoading(false);
        return;
      }
      const accounts = await starknet.request({ type: "wallet_requestAccounts" });
      const userAddress = accounts[0];
      setAddress(userAddress);
      setWalletReady(true);
      setStatus("Wallet connected ✓");
    } catch (e) {
      setStatus("Error: " + e.message);
    }
    setLoading(false);
  }

  async function getQuote() {
    if (!amount) return setStatus("Enter an amount first");
    setLoading(true);
    setStatus("Getting quote...");
    try {
      const amountInHex = "0x" + BigInt(Math.floor(parseFloat(amount) * 1e18)).toString(16);
      const res = await fetch(
        `${AVNU_API}/swap/v2/quotes?sellTokenAddress=${STRK}&buyTokenAddress=${ETH}&sellAmount=${amountInHex}&takerAddress=${address}`
      );
      const data = await res.json();
      console.log("Quote response:", data);
      if (!data || data.length === 0) {
        setStatus("No quotes found");
        setLoading(false);
        return;
      }
      const best = data[0];
      setQuoteData(best);
      const ethAmount = (Number(BigInt(best.buyAmount)) / 1e18).toFixed(6);
      setQuote(ethAmount);
      setStatus("Quote ready ✓");
    } catch (e) {
      setStatus("Error: " + e.message);
    }
    setLoading(false);
  }

  async function executeSwap() {
    if (!quoteData) return setStatus("Get a quote first");
    setLoading(true);
    setStatus("Building swap...");
    try {
      const res = await fetch(`${AVNU_API}/swap/v2/build`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quoteId: quoteData.quoteId,
          takerAddress: address,
          slippage: 0.01,
        }),
      });
      const buildData = await res.json();
      console.log("Build data:", buildData);
      setStatus("Confirm in Argent X...");
      const starknet = window.starknet;
      console.log("Build data:", JSON.stringify(buildData));
const tx = await starknet.request({
  type: "wallet_addInvokeTransaction",
  params: {
    calls: buildData.calls.map(call => ({
      contract_address: call.contractAddress,
      entry_point: call.entrypoint,
      calldata: call.calldata,
    })),
  },
});
      setStatus("Swap submitted! Tx: " + tx.transaction_hash.slice(0, 10) + "...");
      setQuote(null);
      setQuoteData(null);
    } catch (e) {
      setStatus("Error: " + e.message);
    }
    setLoading(false);
  }

  if (!ready) return (
    <div style={{ minHeight: "100vh", background: "#0f0c29", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <p style={{ color: "white" }}>Loading...</p>
    </div>
  );

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg, #0f0c29, #302b63, #24243e)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "'Segoe UI', sans-serif",
    }}>
      <div style={{
        background: "rgba(255,255,255,0.05)",
        border: "1px solid rgba(255,255,255,0.1)",
        borderRadius: 24,
        padding: 40,
        width: 400,
        backdropFilter: "blur(20px)",
      }}>
        <h1 style={{ color: "white", marginBottom: 4, fontSize: 24 }}>⚡ StarkSwap</h1>
        <p style={{ color: "rgba(255,255,255,0.5)", marginBottom: 32, fontSize: 14 }}>
          Swap on Starknet Sepolia
        </p>

        {!authenticated ? (
          <button onClick={login} style={{
            width: "100%", padding: "14px",
            background: "linear-gradient(90deg, #7928ca, #ff0080)",
            border: "none", borderRadius: 12, color: "white",
            fontSize: 16, fontWeight: 600, cursor: "pointer",
          }}>
            Sign in with Google
          </button>
        ) : !walletReady ? (
          <button onClick={connectWallet} disabled={loading} style={{
            width: "100%", padding: "14px",
            background: "linear-gradient(90deg, #7928ca, #ff0080)",
            border: "none", borderRadius: 12, color: "white",
            fontSize: 16, fontWeight: 600, cursor: "pointer",
          }}>
            {loading ? "Connecting..." : "Connect Argent X Wallet"}
          </button>
        ) : (
          <>
            <p style={{ color: "rgba(255,255,255,0.4)", fontSize: 12, marginBottom: 24 }}>
              {address.slice(0, 8)}...{address.slice(-6)}
            </p>

            <div style={{ marginBottom: 12 }}>
              <label style={{ color: "rgba(255,255,255,0.6)", fontSize: 13 }}>You pay</label>
              <div style={{
                background: "rgba(255,255,255,0.07)", borderRadius: 12,
                padding: "12px 16px", marginTop: 6, display: "flex", alignItems: "center", gap: 12,
              }}>
                <input
                  type="number" placeholder="0.0" value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  style={{ flex: 1, background: "none", border: "none", color: "white", fontSize: 20, outline: "none" }}
                />
                <span style={{ color: "white", background: "rgba(255,255,255,0.1)", padding: "4px 10px", borderRadius: 8, fontSize: 14 }}>STRK</span>
              </div>
            </div>

            <div style={{ textAlign: "center", color: "rgba(255,255,255,0.3)", marginBottom: 12 }}>↓</div>

            <div style={{ marginBottom: 24 }}>
              <label style={{ color: "rgba(255,255,255,0.6)", fontSize: 13 }}>You receive</label>
              <div style={{
                background: "rgba(255,255,255,0.07)", borderRadius: 12,
                padding: "12px 16px", marginTop: 6, display: "flex", alignItems: "center", gap: 12,
              }}>
                <span style={{ flex: 1, color: quote ? "white" : "rgba(255,255,255,0.3)", fontSize: 20 }}>
                  {quote || "0.0"}
                </span>
                <span style={{ color: "white", background: "rgba(255,255,255,0.1)", padding: "4px 10px", borderRadius: 8, fontSize: 14 }}>ETH</span>
              </div>
            </div>

            <button onClick={getQuote} disabled={loading} style={{
              width: "100%", padding: "12px",
              background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.15)",
              borderRadius: 12, color: "white", fontSize: 15, cursor: "pointer", marginBottom: 10,
            }}>
              {loading ? "Loading..." : "Get Quote"}
            </button>

            <button onClick={executeSwap} disabled={loading || !quote} style={{
              width: "100%", padding: "14px",
              background: quote ? "linear-gradient(90deg, #7928ca, #ff0080)" : "rgba(255,255,255,0.05)",
              border: "none", borderRadius: 12, color: "white",
              fontSize: 16, fontWeight: 600, cursor: quote ? "pointer" : "not-allowed",
            }}>
              Swap
            </button>

            <button onClick={logout} style={{
              width: "100%", padding: "10px", background: "none",
              border: "none", color: "rgba(255,255,255,0.3)", fontSize: 13, cursor: "pointer", marginTop: 12,
            }}>
              Sign out
            </button>
          </>
        )}

        {status && (
          <p style={{
            marginTop: 20,
            color: status.includes("Error") ? "#ff6b6b" : "rgba(255,255,255,0.5)",
            fontSize: 13, textAlign: "center",
          }}>
            {status}
          </p>
        )}
      </div>
    </div>
  );
}