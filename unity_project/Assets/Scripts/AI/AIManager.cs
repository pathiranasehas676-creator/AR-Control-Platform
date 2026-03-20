using UnityEngine;
using System.Threading.Tasks;

namespace Antigravity.AI
{
    public class AIManager : MonoBehaviour
    {
        public static AIManager Instance { get; private set; }

        private void Awake()
        {
            if (Instance == null) Instance = this;
        }

        public void HandleAIResponse(Core.HistoricalResponse response)
        {
            Debug.Log("AI Processing Narration: " + response.narrative);
            // Link to Voice and Model Loaders
        }
    }
}
