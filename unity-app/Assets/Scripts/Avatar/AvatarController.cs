using UnityEngine;
using UnityEngine.AI;

namespace Antigravity.Avatar
{
    public class AvatarController : MonoBehaviour
    {
        public NavMeshAgent agent;

        void Start()
        {
            if (agent == null) agent = GetComponent<NavMeshAgent>();
            
            if (Camera.main != null)
            {
                agent.SetDestination(Camera.main.transform.position);
            }
        }
    }
}
