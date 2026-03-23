using UnityEngine;
using UnityEngine.Networking;
using System.Collections;

public class MasterMindEngine : MonoBehaviour
{
    public string apiBaseUrl = "http://localhost:8000";
    public AvatarLipSync lipSync;
    public AIDirector director;
    
    [Header("Runtime Info")]
    public string currentJobId;

    public void CompileSystem(string jobId)
    {
        Debug.Log("[MasterMindEngine] Compiling full flow for Job: " + jobId);
        currentJobId = jobId;
        StartCoroutine(FetchJobData(jobId));
    }

    IEnumerator FetchJobData(string jobId)
    {
        string url = apiBaseUrl + "/job/" + jobId;
        using (UnityWebRequest request = UnityWebRequest.Get(url))
        {
            yield return request.SendWebRequest();
            if (request.result == UnityWebRequest.Result.Success)
            {
                // Parse the Job V2 result
                string json = request.downloadHandler.text;
                // Simplified: assuming we have a Job class
                // Job job = JsonUtility.FromJson<Job>(json);
                
                // In Reality, we'd extract URLs from result node
                // For now, let's trigger the components
                string visemeUrl = apiBaseUrl + "/static/audio/audio_" + jobId + "_visemes.json";
                
                // 1. Directing (Camera Setup)
                director.DirectBasedOnText("Simulation trigger");
                
                // 2. LipSync (Audio + Mouth)
                lipSync.StartLipSync(visemeUrl);
                
                Debug.Log("[MasterMindEngine] Compilation SUCCESS. Assets Loading...");
            }
            else
            {
                Debug.LogError("[MasterMindEngine] Failed to connect to Backend.");
            }
        }
    }
}
