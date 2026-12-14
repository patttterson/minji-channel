const meInput = document.querySelector<HTMLInputElement>('#me')!;
meInput.value = await mePlayer.getValue();
meInput.addEventListener('change', () => mePlayer.setValue(meInput.value.trim()));