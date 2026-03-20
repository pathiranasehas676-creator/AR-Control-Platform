using UnityEngine;
using UnityEngine.Networking;
using System.Threading.Tasks;
using Newtonsoft.Json; // Make sure to have JSON .NET or use JsonUtility

namespace Antigravity.Core
{
    public class APIClient : MonoBehaviour
    {
        [Header("Backend Configuration")]
        public string baseUrl = "http://127.0.0.1:8000";

        public async Task<HistoricalResponse> RequestHistoricalData(string location)
        {
            string url = $"{baseUrl}/api/generate";
            
            // Note: In real Unity, we'd use a JSON post or WWWForm
            WWWForm form = new WWWForm();
            form.AddField("place", location);

            using (UnityWebRequest request = UnityWebRequest.Post(url, form))
            {
                var operation = request.SendWebRequest();

                while (!operation.isDone)
                    await Task.Yield();

                if (request.result == UnityWebRequest.Result.Success)
                {
                    Debug.Log("Backend Response: " + request.downloadHandler.text);
                    return JsonUtility.FromJson<HistoricalResponse>(request.downloadHandler.text);
                }
                else
                {
                    Debug.LogError("API Error: " + request.error);
                    return null;
                }
            }
        }
    }
}
