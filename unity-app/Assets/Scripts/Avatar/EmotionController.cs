using UnityEngine;

namespace Antigravity.Avatar
{
    public class EmotionController : MonoBehaviour
    {
        public Animator animator;

        public void SetHappy()
        {
            if (animator != null) animator.SetTrigger("Happy");
        }
        
        public void SetSad()
        {
            if (animator != null) animator.SetTrigger("Sad");
        }
    }
}
