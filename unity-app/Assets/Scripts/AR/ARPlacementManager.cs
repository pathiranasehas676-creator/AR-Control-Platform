using UnityEngine;

namespace Antigravity.AR
{
    public class ARPlacementManager : MonoBehaviour
    {
        public static ARPlacementManager Instance;
        public GameObject placementIndicator;
        public GameObject objectToPlace;

        void Awake()
        {
            if (Instance == null) Instance = this;
            else Destroy(gameObject);
        }

        void Update()
        {
            if (placementIndicator == null) return;

            if (Input.touchCount > 0)
            {
                Touch touch = Input.GetTouch(0);

                if (touch.phase == TouchPhase.Began)
                {
                    if (objectToPlace != null)
                    {
                        Instantiate(objectToPlace, placementIndicator.transform.position, Quaternion.identity);
                    }
                    else
                    {
                        Debug.LogError("[AR] Object to Place is missing in ARPlacementManager!");
                    }
                }
            }
        }
    }
}
