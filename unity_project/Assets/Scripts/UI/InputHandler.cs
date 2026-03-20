using UnityEngine;

namespace Antigravity.UI
{
    public class InputHandler : MonoBehaviour
    {
        public UIManager uiManager;

        void Update()
        {
            if (Input.GetKeyDown(KeyCode.Return))
            {
                uiManager.OnGenerateClicked();
            }
        }
    }
}
