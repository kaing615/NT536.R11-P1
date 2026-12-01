"""Offline API-contract tests: no real credentials, network, or synthesis charges."""
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import Mock, patch
import urllib.error

import vibi_tts as vibi


class VibiTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.root_patch = patch.object(vibi, 'ROOT', self.root)
        self.root_patch.start()
        self.env_patch = patch.dict('os.environ', {'VIBI_API_KEY': 'test-secret'}, clear=True)
        self.env_patch.start()

    def tearDown(self):
        self.env_patch.stop()
        self.root_patch.stop()
        self.temp.cleanup()

    def test_bom_local_config_and_environment_precedence(self):
        (self.root / '.env').write_text('VIBI_MODEL=base\nUNRELATED=ignored\n')
        (self.root / '.env.local').write_text('\ufeffVIBI_MODEL=local\nVIBI_API_KEY=file-secret\n', encoding='utf-8')
        config = vibi.settings()
        self.assertEqual(config['VIBI_MODEL'], 'local')
        self.assertEqual(config['VIBI_API_KEY'], 'test-secret')
        self.assertNotIn('UNRELATED', config)

    def test_reject_insecure_api_url(self):
        with patch.dict('os.environ', {'VIBI_BASE_URL': 'http://example.test'}):
            with self.assertRaisesRegex(ValueError, 'HTTPS'):
                vibi.VibiClient()

    def test_http_failure_hides_provider_body_and_does_not_retry(self):
        client = vibi.VibiClient()
        failure = urllib.error.HTTPError('https://api.vibi.pro/v1/auth/me', 401,
                                        'private details', {}, io.BytesIO(b'test-secret'))
        with patch.object(vibi.urllib.request, 'urlopen', side_effect=failure) as request:
            with self.assertRaisesRegex(RuntimeError, '^Vibi HTTP 401 at /v1/auth/me$'):
                client.request('/v1/auth/me')
        self.assertEqual(request.call_count, 1)

    def test_timeout_resumes_existing_task_and_cache_skips_paid_post(self):
        client = vibi.VibiClient()
        client.request = Mock(side_effect=[{'id': 'saved-task'}, {'status': 'pending'}])
        destination = self.root / 'out.mp3'
        with patch.object(vibi.time, 'monotonic', side_effect=[0, 0, 601]), patch.object(vibi.time, 'sleep'):
            with self.assertRaises(TimeoutError):
                client.synthesize('Xin chao', 'ORION', destination, vibi.PRESETS['ORION'])
        record_path = next((self.root / 'audio/raw/vibi-cache').glob('*.json'))
        self.assertEqual(json.loads(record_path.read_text())['task_id'], 'saved-task')
        self.assertNotIn('test-secret', record_path.read_text())
        client.request = Mock(return_value={'status': 'completed', 'result': {'audio_url': 'https://cdn.test/voice.mp3'}})
        with patch.object(vibi.urllib.request, 'urlopen', return_value=io.BytesIO(b'ID3' + b'0' * 2000)) as download:
            client.synthesize('Xin chao', 'ORION', destination, vibi.PRESETS['ORION'])
        self.assertEqual(client.request.call_count, 1)
        self.assertEqual(client.request.call_args.args[0], '/v1/history/saved-task')
        self.assertFalse(download.call_args.args[0].has_header('Xi-api-key'))
        self.assertGreater(destination.stat().st_size, 1000)
        client.request.reset_mock()
        client.synthesize('Xin chao', 'ORION', destination, vibi.PRESETS['ORION'])
        client.request.assert_not_called()

    def test_failed_task_is_not_recreated_or_charged_again(self):
        client = vibi.VibiClient()
        client.request = Mock(side_effect=[{'id': 'failed-task'}, {'status': 'failed', 'error': 'private'}])
        with self.assertRaisesRegex(RuntimeError, 'failed-task failed'):
            client.synthesize('Test', 'ORION', self.root / 'out.mp3', vibi.PRESETS['ORION'])
        self.assertEqual(client.request.call_count, 2)
        client.request = Mock(return_value={'status': 'failed'})
        with self.assertRaises(RuntimeError):
            client.synthesize('Test', 'ORION', self.root / 'out.mp3', vibi.PRESETS['ORION'])
        self.assertEqual(client.request.call_args.args[0], '/v1/history/failed-task')

    def test_partial_publish_rejected_before_network(self):
        with patch.object(vibi, 'VibiClient') as client:
            with self.assertRaisesRegex(ValueError, 'complete voice pack'):
                vibi.generate({'lines': {'a': {'file': 'a'}, 'b': {'file': 'b'}}}, {'a'}, True, False)
            client.return_value.request.assert_not_called()

    def test_windows_busy_asset_retries_without_synthesis(self):
        source = Mock()
        source.replace.side_effect = [PermissionError('busy'), None]
        destination = self.root / 'voice.wav'
        with patch.object(vibi.time, 'sleep') as sleep:
            vibi.replace_when_available(source, destination)
        self.assertEqual(source.replace.call_count, 2)
        sleep.assert_called_once_with(0.25)


if __name__ == '__main__':
    unittest.main()
