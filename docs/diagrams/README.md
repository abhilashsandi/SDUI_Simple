# Diagrams

Each diagram is a Mermaid text file (`.mmd`) with a PNG picture of it.

| Diagram | Shows |
| --- | --- |
| [architecture](architecture.mmd) | The two containers and who calls whom |
| [page-load](page-load.mmd) | Opening a page: rendered on the server |
| [button-click](button-click.mmd) | Pressing a button: the browser calls the BFF |
| [json-structure](json-structure.mmd) | How the elements of one screen fit together |
| [code-map](code-map.mmd) | Which file uses which |

## Open them in Lucidchart

Lucidchart builds diagrams from Mermaid text with its "diagram as code" feature
([Lucid's guide](https://help.lucid.co/hc/en-us/articles/29549366940948)):

1. In a Lucidchart document, open diagram as code and choose Mermaid.
2. Paste the whole text of one `.mmd` file.
3. Insert it, then move and colour the shapes in Lucidchart as you like.

Lucid does not take Mermaid's colours, so the diagrams here do not set any.

## Change them

Edit the `.mmd` file. GitHub shows Mermaid inside Markdown, and https://mermaid.live shows a
preview while you type. The PNG files were made with Mermaid CLI and are only for quick viewing.
