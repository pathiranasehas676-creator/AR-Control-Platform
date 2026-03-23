using UnityEngine;
using UnityEngine.Networking;
using System.Collections;

namespace Antigravity.Core
{
    public class APIClient : MonoBehaviour
    {
        public static APIClient Instance;

        void Awake()
        {
            if (Instance == null) Instance = this;
            else Destroy(gameObject);
        }

        public IEnumerator SendRequest(string place)
        {
            string url = Utils.Constants.API_URL;

            WWWForm form = new WWWForm();
            form.AddField("place", place);
            // Use Device ID for unique quota tracking in Mastermind mode
            form.AddField("user_id", SystemInfo.deviceUniqueIdentifier);

            using (UnityWebRequest www = UnityWebRequest.Post(url, form))
            {
                yield return www.SendWebRequest();

                if (www.result == UnityWebRequest.Result.Success)
                {
                    if (AI.AIManager.Instance != null)
                        AI.AIManager.Instance.ProcessResponse(www.downloadHandler.text);
                }
                else
                {
                    string errorMsg = www.downloadHandler.text;
                    if (www.responseCode == 429)
                    {
                        Debug.LogWarning("[Mastermind] Quota Exceeded: " + errorMsg);
                        // Trigger UI Error Message
                        var ui = GameObject.FindObjectOfType<UI.UIManager>();
                        if (ui != null) ui.ShowError("Daily Mastermind Quota Exceeded! (Limit: 5)");
                    }
                    else
                    {
                        Debug.LogError("[Core] API Connection Error: " + www.error);
                    }
                }
            }
        }
    }
}
