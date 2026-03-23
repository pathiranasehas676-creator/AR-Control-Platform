using UnityEngine;

namespace Antigravity.AI
{
    public class AIManager : MonoBehaviour
    {
        public static AIManager Instance;

        void Awake()
        {
            if (Instance == null) Instance = this;
            else Destroy(gameObject);
        }

        public void ProcessResponse(string json)
        {
            if (string.IsNullOrEmpty(json))
            {
                Debug.LogError("[AI] Received empty JSON response!");
                return;
            }

            try 
            {
                Core.AIResponse res = JsonUtility.FromJson<Core.AIResponse>(json);
                
                if (ModelLoader.Instance != null) ModelLoader.Instance.LoadModel(res.modelUrl);
                if (VoiceManager.Instance != null) VoiceManager.Instance.PlayVoice(res.audioUrl);
            }
            catch (System.Exception e)
            {
                Debug.LogError("[AI] JSON Parsing Error: " + e.Message);
            }
        }
    }
}
