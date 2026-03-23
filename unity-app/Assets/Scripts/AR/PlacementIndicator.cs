using UnityEngine;

namespace Antigravity.AR
{
    public class PlacementIndicator : MonoBehaviour
    {
        public bool isVisible = false;

        public void SetVisible(bool visible)
        {
            isVisible = visible;
            foreach (Transform child in transform)
            {
                child.gameObject.SetActive(visible);
            }
        }
    }
}
