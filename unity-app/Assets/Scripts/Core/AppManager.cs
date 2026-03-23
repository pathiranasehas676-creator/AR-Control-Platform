using UnityEngine;

namespace Antigravity.Core
{
    public class AppManager : MonoBehaviour
    {
        public static AppManager Instance;

        void Awake()
        {
            if (Instance == null) Instance = this;
            else Destroy(gameObject);
        }

        public void Generate(string place)
        {
            // Keeping for backwards compatibility if needed
            StartCoroutine(APIClient.Instance.SendRequest(place));
        }

        public void SyncAR()
        {
            if (Vortex.Core.VortexAssetLoader.Instance != null)
            {
                Vortex.Core.VortexAssetLoader.Instance.AutoFetchLatestScene();
            }
            else
            {
                Debug.LogError("[AppManager] VortexAssetLoader Instance not found!");
            }
        }
    }
}
