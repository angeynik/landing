// Публичный каталог конфигуратора для блоков лендинга: один запрос на страницу.
let promise;

export function loadCatalog() {
  promise ??= fetch('/api/configurator')
    .then((r) => r.json())
    .then((d) => {
      if (!d.ok) throw new Error(d.error || 'нет каталога');
      return d.catalog;
    })
    .catch((e) => {
      promise = undefined; // при следующем вызове попробуем снова
      throw e;
    });
  return promise;
}
