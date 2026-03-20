using UnityEngine;

namespace Antigravity.Avatar
{
    public class LipSyncController : MonoBehaviour
    {
        [Header("Lip Sync Settings")]
        public AudioSource audioSource;
        public SkinnedMeshRenderer faceMesh;
        public int mouthOpenBlendShapeIndex = 0;
        public float sensitivity = 100f;
        public float maxOpen = 100f;

        private float[] samples = new float[256];

        void Update()
        {
            if (audioSource != null && audioSource.isPlaying)
            {
                audioSource.GetSpectrumData(samples, 0, FFTWindow.Rectangular);
                float loudness = 0f;
                foreach (var sample in samples) loudness += sample;

                // Simple loudness-to-mouth mapping
                float targetWeight = Mathf.Clamp(loudness * sensitivity, 0, maxOpen);
                faceMesh.SetBlendShapeWeight(mouthOpenBlendShapeIndex, targetWeight);
            }
        }
    }
}
