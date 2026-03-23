using UnityEngine;

namespace Antigravity.Avatar
{
    public class LipSyncController : MonoBehaviour
    {
        public AudioSource audioSource;

        void Update()
        {
            if (audioSource != null && audioSource.isPlaying)
            {
                float[] data = new float[256];
                audioSource.GetOutputData(data, 0);
                float volume = 0;
                foreach (var sample in data) volume += Mathf.Abs(sample);
                volume /= 256;

                transform.localScale = new Vector3(1, 1 + volume * 5f, 1); // Enhanced for visibility
            }
        }
    }
}
