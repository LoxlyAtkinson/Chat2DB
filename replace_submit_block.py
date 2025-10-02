from pathlib import Path

path = Path("playwright-mcp-workflow.js")
text = path.read_text()
old = "    snapshotText = await getSnapshotText(client);\n    elements = parseElements(snapshotText);\n    let sendButton = findElementRef(elements, { nameContains: 'send', role: 'button' });\n\n    if (sendButton) {\n      console.log('Submitting query via Send button');\n      await client.send('tools/call', {\n        name: 'browser_click',\n        arguments: {\n          element: 'Send button',\n          ref: sendButton.ref\n        }\n      });\n    } else {\n      console.log('Send button not detected, submitting with Enter key');\n      await client.send('tools/call', {\n        name: 'browser_press_key',\n        arguments: {\n          key: 'Enter'\n        }\n      });\n    }\n"
new = "    const submitResult = await client.send('tools/call', {\n      name: 'browser_evaluate',\n      arguments: {\n        function: `() => {\n          const form = document.querySelector('form');\n          if (!form) return 'form-not-found';\n          form.requestSubmit();\n          return 'submitted';\n        }`\n      }\n    });\n    console.log('Form submission result:', submitResult?.content?.[0]?.text ?? 'unknown');\n    await sleep(1000);\n"
if old not in text:
    raise SystemExit('old send block not found')
text = text.replace(old, new)
path.write_text(text)
