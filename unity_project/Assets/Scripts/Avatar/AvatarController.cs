using UnityEngine;
using UnityEngine.AI;

namespace Antigravity.Avatar
{
    public class AvatarController : MonoBehaviour
    {
        public NavMeshAgent agent;
        public Animator animator;

        public void MoveTo(Vector3 position)
        {
            if (agent != null)
            {
                agent.SetDestination(position);
                if (animator != null) animator.SetBool("IsWalking", true);
            }
        }

        void Update()
        {
            // Simple check to stop animation when reached destination
            if (agent != null && !agent.pathPending)
            {
                if (agent.remainingDistance <= agent.stoppingDistance)
                {
                    if (animator != null) animator.SetBool("IsWalking", false);
                }
            }
        }
    }
}
