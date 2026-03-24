using UnityEngine;
using UnityEngine.Networking;
using System;
using System.Net.WebSockets;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Collections;
using Newtonsoft.Json;

namespace Vortex.Core
{
    /// <summary>
    /// V4: Auto-Fetch + Live WebSocket subscription for the global /ws/live-updates feed.
    /// On startup → fetches the latest completed scene.
    /// While running → receives real-time job_created / job_updated events.
    /// </summary>
    public class LiveFeedClient : MonoBehaviour
    {
        public static LiveFeedClient Instance;

        public string apiBaseUrl = "http://localhost:8000";
        public string wsBaseUrl  = "ws://localhost:8000";

        [Header("References")]
        public VortexAssetLoader assetLoader;

        private ClientWebSocket _ws;
        private CancellationTokenSource _cts;
        private bool _isConnected = false;

        void Awake()
        {
            if (Instance == null) { Instance = this; DontDestroyOnLoad(gameObject); }
            else Destroy(gameObject);
        }

        IEnumerator Start()
        {
            // 1. Auto-fetch the latest scene on startup
            yield return StartCoroutine(AutoFetchLatestJob());

            // 2. Connect to global live-feed WebSocket
            _ = ConnectLiveFeed();
        }

        // ── Auto-Fetch Latest Job ─────────────────────────────────────────────

        private IEnumerator AutoFetchLatestJob()
        {
            string url = $"{apiBaseUrl}/admin/latest-job";
            Debug.Log("[LiveFeed] Auto-fetching latest AR scene...");

            using var req = UnityWebRequest.Get(url);
            yield return req.SendWebRequest();

            if (req.result == UnityWebRequest.Result.Success)
            {
                var job = JsonConvert.DeserializeObject<LatestJobResponse>(req.downloadHandler.text);
                if (job != null && !string.IsNullOrEmpty(job.id))
                {
                    Debug.Log($"[LiveFeed] Latest scene found: {job.id} ({job.place}) → Loading...");
                    assetLoader?.LoadJobAssets(job.id);
                }
            }
            else
            {
                Debug.LogWarning($"[LiveFeed] No completed scene found yet ({req.responseCode}). Waiting for live feed...");
            }
        }

        // ── Global WebSocket Live Feed ─────────────────────────────────────────

        private async Task ConnectLiveFeed()
        {
            string wsUrl = $"{wsBaseUrl}/ws/live-updates";
            _cts = new CancellationTokenSource();

            while (!_cts.IsCancellationRequested)
            {
                try
                {
                    _ws = new ClientWebSocket();
                    await _ws.ConnectAsync(new Uri(wsUrl), _cts.Token);
                    _isConnected = true;
                    Debug.Log("[LiveFeed] ✅ Connected to global live-updates feed.");

                    // Heartbeat task
                    _ = HeartbeatLoop();

                    await ReceiveLoop();
                }
                catch (Exception e)
                {
                    _isConnected = false;
                    Debug.LogWarning($"[LiveFeed] WS disconnected: {e.Message}. Reconnecting in 3s...");
                    await Task.Delay(3000, _cts.Token);
                }
            }
        }

        private async Task HeartbeatLoop()
        {
            while (_ws?.State == WebSocketState.Open)
            {
                await Task.Delay(30000); // 30s
                if (_ws?.State == WebSocketState.Open)
                {
                    var ping = Encoding.UTF8.GetBytes("{\"type\":\"ping\"}");
                    await _ws.SendAsync(new ArraySegment<byte>(ping), WebSocketMessageType.Text, true, _cts.Token);
                }
            }
        }

        private async Task ReceiveLoop()
        {
            byte[] buf = new byte[4096];
            while (_ws?.State == WebSocketState.Open)
            {
                var result = await _ws.ReceiveAsync(new ArraySegment<byte>(buf), _cts.Token);
                if (result.MessageType == WebSocketMessageType.Text)
                {
                    string json = Encoding.UTF8.GetString(buf, 0, result.Count);
                    HandleLiveEvent(json);
                }
                else if (result.MessageType == WebSocketMessageType.Close)
                {
                    break;
                }
            }
        }

        private void HandleLiveEvent(string json)
        {
            try
            {
                var msg = JsonConvert.DeserializeObject<LiveMessage>(json);
                if (msg == null) return;

                switch (msg.type)
                {
                    case "job_created":
                        Debug.Log($"[LiveFeed] 🆕 New job created: {msg.job?.id} ({msg.job?.place})");
                        break;

                    case "job_updated":
                        if (msg.job?.status == "completed")
                        {
                            Debug.Log($"[LiveFeed] ✅ Job completed: {msg.job.id}. Loading assets...");
                            // Switch to main thread to call Unity API
                            UnityMainThreadDispatcher.Enqueue(() => assetLoader?.LoadJobAssets(msg.job.id));
                        }
                        break;

                    case "connected":
                        Debug.Log($"[LiveFeed] Server: {msg.message}");
                        break;
                }
            }
            catch (Exception e)
            {
                Debug.LogWarning($"[LiveFeed] Failed to parse live event: {e.Message}");
            }
        }

        void OnDestroy()
        {
            _cts?.Cancel();
            _ws?.Dispose();
        }

        // ── Data Models ───────────────────────────────────────────────────────

        [Serializable]
        private class LatestJobResponse
        {
            public string id;
            public string place;
            public string mode;
            public string status;
        }

        [Serializable]
        private class LiveMessage
        {
            public string type;
            public string message;
            public LiveJob job;
        }

        [Serializable]
        private class LiveJob
        {
            public string id;
            public string place;
            public string mode;
            public string status;
        }
    }
}
