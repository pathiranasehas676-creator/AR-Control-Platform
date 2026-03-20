using UnityEngine;
using TMPro;

namespace Antigravity.UI
{
    public class LoadingUI : MonoBehaviour
    {
        public GameObject panel;
        public TextMeshProUGUI statusText;

        public void Show(string message)
        {
            panel.SetActive(true);
            statusText.text = message;
        }

        public void Hide() => panel.SetActive(false);
    }
}
