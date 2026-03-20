using UnityEngine;
using System.Collections;
using System.Collections.Generic;

namespace Antigravity.Core
{
    public class AppManager : MonoBehaviour
    {
        public static AppManager Instance { get; private set; }

        [Header("System References")]
        public UI.UIManager uiManager;
        public Core.APIClient apiClient;
        public AR.AdvancedARRenderer arRenderer;

        private void Awake()
        {
            if (Instance == null) Instance = this;
            else Destroy(gameObject);
        }

        public async void GenerateExperience(string location)
        {
            Debug.Log("Starting God-Tier Generation for: " + location);
            
            // 1. Show Loading UI
            uiManager.ShowLoading(true, "Consulting the AI Oracle...");

            // 2. Request from Backend
            var response = await apiClient.RequestHistoricalData(location);

            if (response != null)
            {
                uiManager.UpdateStatus("Materializing 3D Reconstruction...");
                
                // 3. Start Streaming 3D Content
                await arRenderer.StreamHistoricalReconstruction(response.modelUrl, Vector3.zero, Quaternion.identity);

                // 4. Spawn Avatar & Play Voice
                arRenderer.SpawnSmartAvatar(new Vector3(1, 0, 1)); // Spawn 1m away
                
                uiManager.ShowLoading(false);
            }
            else
            {
                uiManager.ShowError("Could not connect to the AI brain.");
            }
        }
    }
}
