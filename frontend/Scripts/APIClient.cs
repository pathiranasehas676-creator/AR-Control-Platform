using UnityEngine;
using UnityEngine.Networking;
using System.Collections;
using System.Collections.Generic;
using System;
using Newtonsoft.Json; // Need to install Newtonsoft JSON for Unity

[Serializable]
public class JobRequest {
    public string placeName;
    public float lat;
    public float lng;
}

[Serializable]
public class JobResponse {
    public string message;
    public string jobId;
}

[Serializable]
public class JobStatusResponse {
    public string status;
    public int progress;
    public string[] script;
    public string videoUrl;
    public VideoImage[] images;
}

[Serializable]
public class VideoImage {
    public string path;
    public string remoteUrl;
}

public class APIClient : MonoBehaviour {
    private string baseUrl = "http://your-server-ip:3000/api";

    public void RequestVideoGeneration(string placeName, float lat, float lng, Action<string> onJobIdReceived) {
        StartCoroutine(PostJob(placeName, lat, lng, onJobIdReceived));
    }

    private IEnumerator PostJob(string placeName, float lat, float lng, Action<string> onJobIdReceived) {
        JobRequest req = new JobRequest { placeName = placeName, lat = lat, lng = lng };
        string json = JsonUtility.ToJson(req);

        using (UnityWebRequest www = UnityWebRequest.PostWwwForm(baseUrl + "/generate-video", json)) {
            byte[] bodyRaw = System.Text.Encoding.UTF8.GetBytes(json);
            www.uploadHandler = new UploadHandlerRaw(bodyRaw);
            www.downloadHandler = new DownloadHandlerBuffer();
            www.SetRequestHeader("Content-Type", "application/json");

            yield return www.SendWebRequest();

            if (www.result == UnityWebRequest.Result.Success) {
                JobResponse res = JsonUtility.FromJson<JobResponse>(www.downloadHandler.text);
                onJobIdReceived?.Invoke(res.jobId);
                Debug.Log("Job Started: " + res.jobId);
            } else {
                Debug.LogError("Error: " + www.error);
            }
        }
    }

    public void CheckStatus(string jobId, Action<JobStatusResponse> onStatusReceived) {
        StartCoroutine(GetStatus(jobId, onStatusReceived));
    }

    private IEnumerator GetStatus(string jobId, Action<JobStatusResponse> onStatusReceived) {
        using (UnityWebRequest www = UnityWebRequest.Get(baseUrl + "/job/" + jobId)) {
            yield return www.SendWebRequest();

            if (www.result == UnityWebRequest.Result.Success) {
                // Using JsonUtility for simple structures or Newtonsoft for complex arrays
                JobStatusResponse res = JsonConvert.DeserializeObject<JobStatusResponse>(www.downloadHandler.text);
                onStatusReceived?.Invoke(res);
            }
        }
    }
}
