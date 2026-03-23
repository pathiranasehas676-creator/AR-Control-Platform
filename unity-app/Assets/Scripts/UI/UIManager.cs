using UnityEngine;
using UnityEngine.UI;
using TMPro;

namespace Antigravity.UI
{
    public class UIManager : MonoBehaviour
    {
        public TMP_InputField inputField;
        public TextMeshProUGUI resultText;

        public void OnSearch()
        {
            if (resultText != null) resultText.text = "Syncing Spatial Data...";
            Core.AppManager.Instance.SyncAR();
        }

        public void OnGenerateClicked()
        {
            OnSearch();
        }

        public void ShowError(string message)
        {
            if (resultText != null) resultText.text = "<color=red>Mastermind Error: " + message + "</color>";
        }
    }
}
