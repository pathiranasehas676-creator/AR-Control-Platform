using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Networking;

/// <summary>
/// V2: ApiClient — HTTP + SSE support for Spatial OS backend.
/// Replaces legacy polling with Server-Sent Events for real-time updates.
/// </summary>
public class ApiClient : MonoBehaviour
{
    [Header("Backend Configuration")]
    [SerializeField] public string BaseUrl = "http://localhost:8000";

    private static ApiClient _instance;
    public static ApiClient Instance => _instance;

    void Awake()
    {
        if (_instance != null && _instance != this) { Destroy(gameObject); return; }
        _instance = this;
        DontDestroyOnLoad(gameObject);
    }

    // ─── Data Model ───────────────────────────────────────────────────────────

    [Serializable]
    public class GenerateLiveRequest
    {
        public string place;
        public string mode;
        public string language;
        public string device_id;
    }

    [Serializable]
    public class GenerateLiveResponse
    {
        public string job_id;
        public string status;
        public bool   cached;
        public string stream_url;
        public ARSceneResult result;
    }

    [Serializable]
    public class SSEPayload
    {
        public string status;
        public string job_id;
        public string error;
        public ARSceneResult result;
    }

    [Serializable]
    public class ARSceneResult
    {
        public string place;
        public string mode;
        public string language;
        public string story;
        public string audio_url;
        public string model_url;
    }

    // ─── POST /generate-live ──────────────────────────────────────────────────

    public IEnumerator GenerateLive(
        string place, string mode, string language,
        Action<GenerateLiveResponse> onSuccess,
        Action<string> onError)
    {
        var form = new WWWForm();
        form.AddField("place",     place);
        form.AddField("mode",      mode);
        form.AddField("language",  language);
        form.AddField("device_id", SystemInfo.deviceUniqueIdentifier);

        string token = PlayerPrefs.GetString("ar_token", "");
        using var req = UnityWebRequest.Post($"{BaseUrl}/generate-live", form);
        req.SetRequestHeader("Authorization", $"Bearer {token}");

        yield return req.SendWebRequest();

        if (req.result != UnityWebRequest.Result.Success)
        {
            onError?.Invoke(req.error);
            yield break;
        }

        var response = JsonUtility.FromJson<GenerateLiveResponse>(req.downloadHandler.text);

        // If cached → result already available
        if (response.cached && response.result != null)
        {
            onSuccess?.Invoke(response);
            yield break;
        }

        // Not cached → subscribe to SSE stream
        yield return StartCoroutine(SubscribeSSE(response.job_id, onSuccess, onError));
    }

    // ─── GET /stream/{job_id}  (SSE) ─────────────────────────────────────────

    public IEnumerator SubscribeSSE(
        string jobId,
        Action<GenerateLiveResponse> onSuccess,
        Action<string> onError)
    {
        string url = $"{BaseUrl}/stream/{jobId}";
        using var req = UnityWebRequest.Get(url);
        req.downloadHandler = new DownloadHandlerBuffer();
        req.SendWebRequest();

        int  lastLen = 0;
        bool done    = false;

        while (!done && !req.isDone)
        {
            yield return new WaitForSeconds(0.5f);

            string raw    = req.downloadHandler.text;
            string newData = raw.Substring(lastLen);
            lastLen = raw.Length;

            foreach (string line in newData.Split('\n'))
            {
                if (!line.StartsWith("data: ")) continue;
                string json    = line.Substring(6).Trim();
                var    payload = JsonUtility.FromJson<SSEPayload>(json);

                if (payload.status == "completed" && payload.result != null)
                {
                    onSuccess?.Invoke(new GenerateLiveResponse
                    {
                        job_id = payload.job_id,
                        status = "completed",
                        result = payload.result
                    });
                    done = true;
                }
                else if (payload.status == "failed")
                {
                    onError?.Invoke(payload.error ?? "Pipeline failed");
                    done = true;
                }
            }
        }

        if (!done && req.isDone && req.result != UnityWebRequest.Result.Success)
            onError?.Invoke(req.error);
    }

    // ─── GET /api/ar/latest  (legacy fallback for offline demo) ──────────────

    public IEnumerator GetLatestScene(Action<ARSceneResult> onSuccess, Action<string> onError)
    {
        using var req = UnityWebRequest.Get($"{BaseUrl}/api/ar/latest");
        yield return req.SendWebRequest();

        if (req.result != UnityWebRequest.Result.Success) { onError?.Invoke(req.error); yield break; }
        var result = JsonUtility.FromJson<ARSceneResult>(req.downloadHandler.text);
        onSuccess?.Invoke(result);
    }
}
