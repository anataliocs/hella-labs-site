// Videos (/videos/): talks and demos from the Hella Labs YouTube channel, newest first

export interface Video {
  // YouTube video id
  id: string;
  title: string;
  description: string;
  // Date the video went up on YouTube (YYYY-MM-DD), the VideoObject `uploadDate`
  uploadDate: string;
  // Running time as an ISO 8601 duration (3:04 → "PT3M4S"), the VideoObject `duration`
  duration: string;
}

export const youtubeChannelUrl = "https://www.youtube.com/@hella-labs";

export const videos: Video[] = [
  {
    id: "O24v0wPksuk",
    title: "Web3 Chaos Engineering with Anvil Foundry Testcontainers and a WireMock Proxy",
    description:
      "Simulate flaky RPC nodes and network faults in your integration tests by putting a WireMock proxy in front of a Foundry Anvil Testcontainer.",
    uploadDate: "2026-11-24",
    duration: "PT3M4S",
  },
];
