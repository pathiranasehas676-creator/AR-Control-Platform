using UnityEngine;

namespace Antigravity.UI
{
    public class LoadingUI : MonoBehaviour
    {
        public GameObject loadingPanel;

        public void Show()
        {
            if (loadingPanel != null) loadingPanel.SetActive(true);
        }

        public void Hide()
        {
            if (loadingPanel != null) loadingPanel.SetActive(false);
        }
    }
}
