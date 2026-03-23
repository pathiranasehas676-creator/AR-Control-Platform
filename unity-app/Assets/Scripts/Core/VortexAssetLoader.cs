using UnityEngine;
using UnityEngine.Networking;
using System.Collections;
using System.IO;

namespace Vortex.Core
{
    public class VortexAssetLoader : MonoBehaviour
    {
        public static VortexAssetLoader Instance;

        void Awake()
        {
            if (Instance == null) Instance = this;
            else Destroy(gameObject);
        }

        public string apiBaseUrl = "http://localhost:8000";
        public string authToken = "";

        [Header("Asset Targets")]
        public AudioSource audioSource;
        public GameObject avatarModel;
        
        // Event for when all assets are ready
        public delegate void OnAssetsLoaded(JobResult result);
        public static event OnAssetsLoaded AssetsReady;

        [System.Serializable]
        public class JobResult
        {
            public string id;
            public string status;
            public ResultData result;
        }

        [System.Serializable]
        public class ResultData
        {
            public string narrative;
            public string audioUrl;
            public string visemeUrl;
            public string modelUrl;
            public string scene_mode;
            public string emotion;
        }

        public void LoadJobAssets(string jobId)
        {
            StartCoroutine(FetchJobData(jobId));
        }

        public void AutoFetchLatestScene()
        {
            Debug.Log("[Vortex] Auto-Fetching Latest AR Scene...");
            StartCoroutine(FetchLatestSceneData());
        }

        private IEnumerator FetchLatestSceneData()
        {
            string url = $"{apiBaseUrl}/api/ar/latest";
            using (UnityWebRequest webRequest = UnityWebRequest.Get(url))
            {
                yield return webRequest.SendWebRequest();

                if (webRequest.result != UnityWebRequest.Result.Success)
                {
                    Debug.LogError($"[Vortex] Failed to fetch latest scene: {webRequest.error}");
                }
                else
                {
                    JobResult job = JsonUtility.FromJson<JobResult>(webRequest.downloadHandler.text);
                    if (job != null && !string.IsNullOrEmpty(job.id))
                    {
                        Debug.Log($"[Vortex] Found latest Scene ID: {job.id}. Orchestrating UI update...");
                        LoadJobAssets(job.id);
                    }
                }
            }
        }

        private IEnumerator FetchJobData(string jobId)
        {
            string url = $"{apiBaseUrl}/job/{jobId}";
            using (UnityWebRequest webRequest = UnityWebRequest.Get(url))
            {
                yield return webRequest.SendWebRequest();

                if (webRequest.result != UnityWebRequest.Result.Success)
                {
                    Debug.LogError($"[Vortex] Failed to fetch job data: {webRequest.error}");
                }
                else
                {
                    JobResult job = JsonUtility.FromJson<JobResult>(webRequest.downloadHandler.text);
                    if (job.status == "completed")
                    {
                        Debug.Log($"[Vortex] Job {jobId} found. Orchestrating asset download...");
                        
                        // 1. Download Audio
                        StartCoroutine(DownloadAudio(job.result.audioUrl));
                        
                        // 2. Download Visemes
                        StartCoroutine(DownloadVisemes(job.result.visemeUrl));
                        
                        // 3. Download Model if present
                        if (!string.IsNullOrEmpty(job.result.modelUrl))
                        {
                            StartCoroutine(DownloadModel(job.result.modelUrl));
                        }

                        AssetsReady?.Invoke(job);
                    }
                }
            }
        }

        private IEnumerator DownloadAudio(string audioUrl)
        {
            string url = $"{apiBaseUrl}{audioUrl}";
            using (UnityWebRequest www = UnityWebRequestMultimedia.GetAudioClip(url, AudioType.MPEG))
            {
                yield return www.SendWebRequest();

                if (www.result != UnityWebRequest.Result.Success)
                {
                    Debug.LogError($"[Vortex] Audio download error: {www.error}");
                }
                else
                {
                    AudioClip clip = DownloadHandlerMultimedia.GetAudioClip(www);
                    if (audioSource != null)
                    {
                        audioSource.clip = clip;
                        audioSource.Play();
                        Debug.Log("[Vortex] Narrator stream initialized.");
                    }
                }
            }
        }

        private IEnumerator DownloadVisemes(string visemeUrl)
        {
            string url = $"{apiBaseUrl}{visemeUrl}";
            using (UnityWebRequest www = UnityWebRequest.Get(url))
            {
                yield return www.SendWebRequest();

                if (www.result == UnityWebRequest.Result.Success)
                {
                    Debug.Log("[Vortex] Viseme sync data loaded.");
                    AvatarLipSync lipSync = (avatarModel != null) ? avatarModel.GetComponent<AvatarLipSync>() : FindObjectOfType<AvatarLipSync>();
                    if (lipSync != null)
                    {
                        lipSync.InitializeWithData(www.downloadHandler.text);
                    }
                }
            }
        }

        private IEnumerator DownloadModel(string modelUrl)
        {
            Debug.Log($"[Vortex] Spatial Mesh download requested: {modelUrl}");
            // Model loading logic (e.g. GLTFast or UnityGLTF) can be implemented here
            yield return null;
        }
    }
}
