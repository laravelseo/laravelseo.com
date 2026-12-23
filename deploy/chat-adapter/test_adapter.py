import importlib.util
import pathlib
import unittest

spec = importlib.util.spec_from_file_location('adapter', pathlib.Path(__file__).with_name('laravelseo-chat-adapter.py'))
adapter = importlib.util.module_from_spec(spec)
spec.loader.exec_module(adapter)


class ProjectionTest(unittest.TestCase):
    def test_pins_model_and_ignores_untrusted_options(self):
        message = {'role': 'user', 'content': 'one word', 'images': ['opaque']}
        projected = adapter.project({'model': 'gemma3:4b', 'stream': True, 'think': True,
                                     'options': {'num_predict': 99999}, 'messages': [message]})
        self.assertEqual(projected, {'model': 'gemma4:e2b', 'stream': True, 'think': False,
                                     'messages': [{'role': 'user', 'content': 'one word'}],
                                     'options': {'num_predict': 384}})

    def test_rejects_non_text_and_big_inputs(self):
        for message in ({'role': 'system', 'content': 'internal instruction'},
                        {'role': 'user', 'content': ['not text']},
                        {'role': 'user', 'content': 'é' * 4097}):
            with self.subTest(message_type=type(message['content'])):
                with self.assertRaises(ValueError):
                    adapter.project({'messages': [message]})

    def test_rejects_missing_final_user_input(self):
        with self.assertRaises(ValueError):
            adapter.project({'messages': [{'role': 'assistant', 'content': 'reply'}]})


if __name__ == '__main__':
    unittest.main()
