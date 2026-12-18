import { http, createConfig } from "wagmi";
import { baseSepolia, localhost } from "wagmi/chains";
import { injected } from "wagmi/connectors";

export const config = createConfig({
  chains: [baseSepolia, localhost],
  connectors: [injected()],
  transports: {
    [baseSepolia.id]: http("https://sepolia.base.org"),
    [localhost.id]: http("http://127.0.0.1:8545"),
  },
  ssr: true,
});
