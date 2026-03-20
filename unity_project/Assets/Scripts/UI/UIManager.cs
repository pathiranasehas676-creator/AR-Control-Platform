using UnityEngine;
using UnityEngine.UI;
using TMPro;

namespace Antigravity.UI
{
    public class UIManager : MonoBehaviour
    {
        [Header("UI Elements")]
        public TMP_InputField locationInput;
        public Button generateButton;
        public GameObject loadingOverlay;
        public TextMeshProUGUI statusText;

        public void OnGenerateClicked()
        {
            string loc = locationInput.text;
            if (!string.IsNullOrEmpty(loc))
            {
                Core.AppManager.Instance.GenerateExperience(loc);
            }
        }

        public void ShowLoading(bool show, string message = "")
        {
            loadingOverlay.SetActive(show);
            if (show) statusText.text = message;
        }

        public void UpdateStatus(string message)
        {
            statusText.text = message;
        }

        public void ShowError(string error)
        {
            statusText.text = "<color=red>Error: </color>" + error;
            Invoke("ClearStatus", 3f);
        }

        private void ClearStatus() => statusText.text = "";
    }
}
