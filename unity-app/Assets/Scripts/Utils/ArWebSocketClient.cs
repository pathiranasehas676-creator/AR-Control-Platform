using System;
using System.Net.WebSockets;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using UnityEngine;
using Newtonsoft.Json;
using System.Collections.Concurrent;

namespace ArProject.Utils
{
    /// <summary>
    /// V3: Real-time Audio Streamer via WebSockets.
    /// Collects MP3 chunks and plays them as speech/audio.
    /// </summary>
    public class ArWebSocketClient : MonoBehaviour
    {
        private ClientWebSocket ws;
        private CancellationTokenSource cts;
        private string wsUrl;

        public event Action<string> OnStatusUpdate;
        public event Action<byte[]> OnAudioChunkReceived;
        public event Action OnCompleted;

        public async void ConnectAndStream(string jobId)
        {
            wsUrl = $"ws://localhost:8000/ws/ar/{jobId}";
            ws = new ClientWebSocket();
            cts = new CancellationTokenSource();

            try
            {
                await ws.ConnectAsync(new Uri(wsUrl), cts.Token);
                Debug.Log($"[WS] Connected to {wsUrl} ⚡");
                _ = ReceiveLoop();
            }
            catch (Exception e)
            {
                Debug.LogError($"[WS] Connection failed: {e.Message}");
            }
        }

        private async Task ReceiveLoop()
        {
            byte[] buffer = new byte[16384]; // 16KB read buffer
            while (ws.State == WebSocketState.Open)
            {
                var result = await ws.ReceiveAsync(new ArraySegment<byte>(buffer), cts.Token);
                
                if (result.MessageType == WebSocketMessageType.Text)
                {
                    string json = Encoding.UTF8.GetString(buffer, 0, result.Count);
                    HandleJson(json);
                }
                else if (result.MessageType == WebSocketMessageType.Binary)
                {
                    byte[] chunk = new byte[result.Count];
                    Array.Copy(buffer, chunk, result.Count);
                    OnAudioChunkReceived?.Invoke(chunk);
                }
                else if (result.MessageType == WebSocketMessageType.Close)
                {
                    await ws.CloseAsync(WebSocketCloseStatus.NormalClosure, "Closed", cts.Token);
                }
            }
        }

        private void HandleJson(string json)
        {
            try {
                var payload = JsonConvert.DeserializeObject<dynamic>(json);
                string status = payload.status;
                OnStatusUpdate?.Invoke(status);

                if (status == "completed") {
                    OnCompleted?.Invoke();
                }
            } catch (Exception) {
                Debug.LogWarning($"[WS] Failed to parse JSON: {json}");
            }
        }

        public void Disconnect()
        {
            cts?.Cancel();
            ws?.Dispose();
        }

        void OnDestroy() => Disconnect();
    }
}
