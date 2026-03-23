using UnityEngine;
using UnityEngine.XR.ARFoundation;

namespace Antigravity.AR
{
    public class ARSessionController : MonoBehaviour
    {
        public static ARSessionController Instance;
        public ARSession session;

        void Awake()
        {
            if (Instance == null) Instance = this;
            else Destroy(gameObject);
        }

        public void ResetSession()
        {
            session.Reset();
        }
    }
}
