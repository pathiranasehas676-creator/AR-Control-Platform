using UnityEngine;
using UnityEngine.XR.ARFoundation;

namespace Antigravity.AR
{
    public class ARSessionController : MonoBehaviour
    {
        public ARSession arSession;

        public void ResetSession()
        {
            arSession.Reset();
            Debug.Log("AR Session Reset.");
        }

        public void ToggleTracking(bool enabled)
        {
            arSession.enabled = enabled;
        }
    }
}
