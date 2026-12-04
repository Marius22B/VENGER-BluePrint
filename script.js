
"use strict";

/* =====================================================
   VENGER: THE LAST SECRET
   Complete browser-game script
   Story, interviews, investigations, evidence, files,
   evidence board, autosave and three manual save slots.
===================================================== */

const SAVE_VERSION = 3;
const AUTO_SAVE_KEY = "venger_autosave_v3";
const SAVE_SLOT_PREFIX = "venger_save_v3_";
const DEVICE_KEY = "venger_device";
const EVIDENCE_PER_CASE = 10;
const PART_ORDER = ["prologue", "case01", "case02", "case03", "case04"];

function safeGet(key) {
    try { return localStorage.getItem(key); }
    catch (error) { console.warn("Storage read failed:", error); return null; }
}

function safeSet(key, value) {
    try { localStorage.setItem(key, value); return true; }
    catch (error) { console.error("Storage write failed:", error); return false; }
}

function createNewState() {
    return {
        version: SAVE_VERSION,
        gameStarted: false,
        activePart: "prologue",
        sceneIndex: 0,
        screen: "menu",
        resumeScreen: "story",
        completedParts: [],
        unlockedParts: ["prologue"],
        collectedEvidence: [],
        investigatedRooms: [],
        unlockedFiles: [],
        connections: [],
        interviewIndex: 0,
        interviewAnswers: {},
        currentRoomId: null,
        caseCompletedScreen: false,
        savedAt: null
    };
}

let currentDevice = safeGet(DEVICE_KEY);
let state = createNewState();
let currentRoom = null;
let currentClue = null;
let selectedEvidence = [];
let objectRotation = 0;
let objectZoom = 1;
let interviewAnswerShown = false;
let textSize = 16;
let toastTimer = null;

function makeClues(rows) {
    return rows.map(([id, title, symbol, description, detail, hidden]) => ({
        id, title, symbol, description, detail, hidden
    }));
}

function makeInterview(title, speaker, location, questions) {
    return {
        title,
        speaker,
        location,
        questions: questions.map(([question, answers]) => ({
            question,
            answers: answers.map(([text, response]) => ({ text, response }))
        }))
    };
}

function makeRoom(title, description, rows) {
    return {
        title,
        description,
        clues: makeClues(rows)
    };
}

/* =====================================================
   STORY AND CASE DATA — ESTIMATED TOTAL: ABOUT 2 HOURS
===================================================== */

const parts = {
    prologue: {
        id: "prologue",
        chapter: "PROLOGUE",
        title: "THE UNKNOWN LETTER",
        location: "Cluj-Napoca",
        duration: "10 MIN",
        description: "A mysterious letter brings Claudia back to the past.",
        scenes: [
            {
                title: "THE UNKNOWN LETTER",
                text: `Monday. 11:47 PM. Cluj-Napoca.

The city is almost silent. Claudia, a 21-year-old private detective, returns home after a long day. Something unusual is waiting outside her door.`
            },
            {
                title: "THE BLACK ENVELOPE",
                text: `A black envelope lies on the floor. There is no name on it.

Inside, Claudia finds an old photograph of her father, Daniel, and a mysterious letter. She has not seen his face in fifteen years. The handwriting on the envelope looks recent.`
            },
            {
                title: "A WARNING",
                text: `Claudia unfolds the letter.

"Claudia, if you are reading this, it means the truth has finally found you. Start in Cluj. Find Adrian Varga. And whatever happens... do not trust Cristi."

There is no signature. Only a small number written at the bottom of the page: 05.`
            },
            {
                title: "THE FIRST CLUE",
                text: `Her phone suddenly rings. An unknown voice whispers: "You should have left the past alone."

The call ends. Claudia looks at the photograph again. She knows that this is only the beginning. By morning, she will be on her way to Adrian Varga's mansion.`
            }
        ]
    },

    case01: {
        id: "case01",
        chapter: "CASE 01",
        title: "THE SILENT WITNESS",
        location: "Adrian Varga's Mansion, Cluj-Napoca",
        duration: "35 MIN",
        description: "Investigate Adrian Varga's mansion and the five people connected to him.",

        scenes: [
            {
                title: "THE SILENT WITNESS",
                text: `The next morning, Claudia arrives at Adrian Varga's mansion in Cluj-Napoca. Adrian, a wealthy businessman, has been found dead inside his home.

The police have secured the property, but the circumstances remain unclear. Five people had connections to Adrian. Five people may know something. One of them is hiding a much darker secret.`
            },
            {
                title: "FIVE PEOPLE",
                text: `Claudia reviews the names she has been given: Cristi, Adrian's old friend; Elena, a former business partner; Victor, the property manager; Irina, a journalist; and Andrei, Adrian's lawyer.

Cristi has agreed to speak with her. His warning about the past may be important, but Claudia knows that a warning is not proof.`
            }
        ],

        interview: makeInterview(
            "INTERROGATION — CRISTI",
            "CRISTI",
            "Adrian Varga's mansion, Cluj-Napoca",
            [
                [
                    "Tell me about your friendship with Adrian.",
                    [
                        [
                            "Ask about your history.",
                            `We knew each other for twelve years. We had disagreements, but Adrian was important to me. There are things from our past I would rather not discuss.`
                        ],
                        [
                            "Ask whether you worked together.",
                            `Not anymore. Adrian and I had different ideas about the company. Andrei handled most of the legal documents.`
                        ]
                    ]
                ],
                [
                    "When did you last see Adrian?",
                    [
                        [
                            "Ask for the exact details.",
                            `Around nine in the evening. We spoke briefly. He seemed worried, but he did not tell me why.`
                        ],
                        [
                            "Ask whether anyone can confirm it.",
                            `We were alone. I understand how that sounds, but I am telling you the truth.`
                        ]
                    ]
                ],
                [
                    "Why did Adrian invite you here?",
                    [
                        [
                            "Ask what Adrian wanted to discuss.",
                            `He said he had found something from our past. Something involving five people. He mentioned a document and the name Mirror Project.`
                        ],
                        [
                            "Ask whether Andrei was involved.",
                            `Yes. Adrian said Andrei knew more than he was admitting. But do not assume that makes him guilty.`
                        ]
                    ]
                ]
            ]
        ),

        rooms: {
            entrance: makeRoom(
                "ENTRANCE HALL",
                "The mansion's entrance hall is quiet. A large clock hangs above the stairs. The house staff insist that nobody entered after the police arrived.",
                [
                    [
                        "c1_visitor_register",
                        "Visitor Register",
                        "📖",
                        "A visitor register lies on a small table.",
                        "One entry records a visit from Andrei, Adrian's lawyer. The time is unusual, but the register does not prove what happened during his visit.",
                        "The ink on Andrei's entry looks newer than the entries around it. Someone may have altered the register."
                    ],
                    [
                        "c1_key_tag",
                        "Brass Key Tag",
                        "🔑",
                        "A small brass key tag has been left near the staircase.",
                        "The tag is marked with the number 05. No key is attached to it.",
                        "The number 05 appears again on the torn photograph. It may refer to a room, a file, or something else."
                    ]
                ]
            ),

            living: makeRoom(
                "LIVING ROOM",
                "The living room looks carefully arranged. A cold fireplace stands against the wall. A few personal objects have been left behind.",
                [
                    [
                        "c1_torn_photo",
                        "Torn Photograph",
                        "🖼️",
                        "A damaged photograph shows Adrian, Cristi, Andrei and two unidentified people.",
                        "One face has been deliberately removed from the photograph.",
                        "On the back, Claudia finds the number 05 and the words: ONE PROMISE. FIVE SIGNATURES."
                    ],
                    [
                        "c1_handwritten_note",
                        "Handwritten Note",
                        "✉️",
                        "A folded note is hidden beneath a book.",
                        "It reads: 'The five of us agreed to keep it buried.'",
                        "The handwriting resembles the writing found on a document in Adrian's office."
                    ]
                ]
            ),

            office: makeRoom(
                "PRIVATE OFFICE",
                "Adrian's office is filled with folders and old business records. Several drawers have been left open.",
                [
                    [
                        "c1_financial_agreement",
                        "Incomplete Document",
                        "📄",
                        "A financial agreement involving five people lies on the desk.",
                        "The final page is missing. A partial signature appears at the bottom of the remaining page.",
                        "The visible part of the signature resembles Andrei's name. It is not enough to prove that he committed a crime."
                    ],
                    [
                        "c1_mirror_holder",
                        "Empty File Holder",
                        "🗂️",
                        "An empty file holder is labelled MIRROR FILE.",
                        "A second label inside reads: ARCHIVE COPY — ORIGINAL REQUIRED.",
                        "The original document may have been moved somewhere outside the mansion."
                    ]
                ]
            ),

            library: makeRoom(
                "LIBRARY",
                "The library is full of old books. A desk lamp is still switched on, although nobody appears to have used the room recently.",
                [
                    [
                        "c1_warning_letter",
                        "Hidden Letter",
                        "📜",
                        "A letter is hidden between the pages of an old book.",
                        "The letter warns Adrian not to release the original documents.",
                        "The letter has no signature. Someone wanted Adrian to be afraid without revealing their identity."
                    ],
                    [
                        "c1_adrian_photo",
                        "Old Photograph",
                        "📷",
                        "A photograph shows Adrian standing beside Andrei at a business event.",
                        "The photograph appears to be several years old.",
                        "On the back, someone wrote: 'To new beginnings. A.V.' The initials may belong to Adrian Varga."
                    ]
                ]
            ),

            garden: makeRoom(
                "GARDEN",
                "The garden is wet from the rain. Near the path, Claudia notices two objects that appear to have been left behind.",
                [
                    [
                        "c1_visitor_receipt",
                        "Visitor's Receipt",
                        "🧾",
                        "A receipt has been found near the garden entrance.",
                        "The printed time does not match the timeline Cristi gave Claudia.",
                        "The receipt does not identify the visitor. Someone may have used it to create a false timeline."
                    ],
                    [
                        "c1_broken_watch",
                        "Broken Watch",
                        "⌚",
                        "A broken wristwatch lies beside the garden path.",
                        "The hands have stopped at 9:17.",
                        "A stopped watch cannot establish the exact time of an event. Claudia needs more evidence."
                    ]
                ]
            )
        },

        teaser: "THE MIRROR PROJECT IS NOT OVER."
    },

    case02: {
        id: "case02",
        chapter: "CASE 02",
        title: "THE FORGOTTEN LETTER",
        location: "Botoșani Archive, Romania",
        duration: "30 MIN",
        description: "Find file 17-B and discover why Mihai Popescu was connected to Daniel.",

        scenes: [
            {
                title: "THE FORGOTTEN LETTER",
                text: `Three days have passed since Claudia completed her investigation at Adrian Varga's mansion.

The evidence points toward an old agreement involving five people.

But one name keeps appearing in the documents:

Mihai Popescu.

Claudia has never met him. She does not know whether he is a witness, a friend of Daniel, or someone who knows much more than he should.

Before leaving Cluj, she checks the photograph one more time.

On the back, beneath Daniel's handwriting, she notices a small address.

Botoșani.

There is only one sentence beneath it:

"Find the forgotten letter."`
            },
            {
                title: "A NEW LOCATION",
                text: `Botoșani, Romania. 8:35 AM.

The train journey has been quiet. Claudia has spent most of the morning reading the documents collected in Cluj.

Now she stands in front of an old archive building.

The address matches the one written on the photograph found inside Adrian's private office.

The building looks ordinary from outside. A few people enter and leave through the main doors.

Claudia notices a second entrance on the side of the building.

Someone has recently changed its lock.`
            },
            {
                title: "THE MESSAGE",
                text: `Her phone vibrates.

UNKNOWN NUMBER.

A new message appears:

"Look for file 17-B.

Do not ask the archivist about Daniel.

He is not what he seems."

Claudia reads the message twice.

The sender knows that she has arrived in Botoșani.

She looks around the street, but nobody appears to be watching her.

She puts the phone away.

The message raises more questions than it answers.`
            },
            {
                title: "THE ARCHIVE",
                text: `Inside, the archive is almost empty.

Rows of old documents disappear into the darkness. A reception desk stands near the entrance.

A woman sits behind it, organizing several folders.

Claudia approaches.

"Good morning. I'm looking for an old file. The number is 17-B."

The woman stops writing.

For a moment, she says nothing.

"That file is not available to the public."

Claudia places Daniel's photograph on the desk.

The woman's expression changes.

"Where did you get this photograph?"`
            },
            {
                title: "THE ARCHIVIST",
                text: `The woman's name is Mrs. Marin.

She has worked at the archive for many years.

Claudia explains that she is investigating an old agreement involving several people.

Mrs. Marin looks at the photograph again.

"I remember that man," she says.

"Daniel visited this building many years ago."

Claudia leans forward.

"What was he looking for?"

Mrs. Marin closes the folder in front of her.

"I was told never to discuss that matter."

Before Claudia can ask another question, the archivist stands up and walks toward a locked office.

Something about her reaction suggests that she recognizes more than she is willing to admit.`
            },
            {
                title: "THE MISSING RECORD",
                text: `Mrs. Marin returns with an old transfer ledger.

She opens it carefully.

Several pages have been damaged, but one entry remains readable.

FILE 17-B.

The record says the file was moved from the public archive into a restricted collection.

There is no destination listed.

"Who authorized the transfer?" Claudia asks.

Mrs. Marin points to a code written beside the entry.

"I don't remember who used that code. It was years ago."

Claudia recognizes part of it.

The same code appeared on the MIRROR FILE holder in Adrian Varga's office.

The connection between the archive and the mansion is becoming clearer.`
            },
            {
                title: "FILE 17-B",
                text: `After several minutes, Mrs. Marin returns with a small key.

She unlocks a restricted room.

Inside, Claudia finds several boxes marked with old reference numbers.

One of them bears the marking:

17-B.

The folder contains a partial list of five people and several references to the Mirror Project.

There is also a letter written by Daniel.

The last line reads:

"If the original is missing, look for the second copy."

Claudia carefully closes the folder.

The investigation has changed.

She is no longer searching only for information about Adrian Varga.

She is searching for the reason her father disappeared.`
            }
        ],

        interview: makeInterview(
            "INTERVIEW — THE ARCHIVIST",
            "MRS. MARIN",
            "Botoșani Archive",
            [
                [
                    "Do you recognize Mihai Popescu?",
                    [
                        [
                            "Ask about his work at the archive.",
                            `Mihai worked here many years ago. He was very careful with the records.

Sometimes he stayed after closing time.

He left suddenly after a disagreement about a sealed document.`
                        ],
                        [
                            "Ask whether Mihai knew Daniel.",
                            `I saw them together once.

They spoke in the reading room. Daniel looked worried, and Mihai kept checking the entrance.

I was told it was a private matter.`
                        ]
                    ]
                ],
                [
                    "What is file 17-B?",
                    [
                        [
                            "Ask to see the file register.",
                            `The register says it was transferred, but there is no destination listed.

That is unusual. Transfers always leave a record.`
                        ],
                        [
                            "Ask who sealed the file.",
                            `The authorization came from someone outside the archive.

I cannot give you a name without checking the old paperwork.`
                        ]
                    ]
                ],
                [
                    "Why were you warned not to ask about Daniel?",
                    [
                        [
                            "Ask directly what she knows about Daniel.",
                            `Daniel visited the archive more than once.

He was searching for something connected to an old project.

I never learned exactly what he found.`
                        ],
                        [
                            "Ask whether someone has been watching the archive.",
                            `A man came here last week and asked about the same file.

He did not sign the visitor book.

I remember that he carried a dark document case.`
                        ]
                    ]
                ],
                [
                    "Do you know where the second copy went?",
                    [
                        [
                            "Ask about the transfer records.",
                            `There was an old records office in Cluj.

Some documents were transferred there before this archive was reorganized.

I do not know whether the second copy survived.`
                        ],
                        [
                            "Ask whether Daniel left a message.",
                            `He left a sealed letter.

I was told to keep it with the restricted files until someone came looking for file 17-B.

I believe that someone is you.`
                        ]
                    ]
                ]
            ]
        ),

        rooms: {
            reception: makeRoom(
                "RECEPTION",
                "A narrow reception area with old registers, a visitor book and a locked cabinet.",
                [
                    [
                        "c2_request_form",
                        "Archive Request Form",
                        "📋",
                        "A request form has been left beside the visitor book.",
                        "The form asks for file 17-B and lists Mihai Popescu as the original requester.",
                        "The request was reopened three days ago using a name that does not appear on the archive's current staff list."
                    ],
                    [
                        "c2_visitor_book",
                        "Visitor Book",
                        "📖",
                        "The visitor book contains several entries from the last month.",
                        "One entry has no name, only a time and the words 'MIRROR — urgent'.",
                        "The handwriting resembles a note found in the Varga mansion, but Claudia cannot yet identify the writer."
                    ]
                ]
            ),

            stacks: makeRoom(
                "PUBLIC STACKS",
                "Rows of shelves hold old local records, newspaper collections and business documents.",
                [
                    [
                        "c2_catalog_card",
                        "Catalog Card",
                        "🗃️",
                        "A catalog card refers to a collection moved from another building.",
                        "The collection contains business correspondence from fifteen years ago.",
                        "A small annotation points to a shelf that is not listed on the public catalog."
                    ],
                    [
                        "c2_shelf_note",
                        "Shelf Note",
                        "📝",
                        "A folded note is tucked behind a row of old books.",
                        "It reads: 'The copy is safe. The original is not.'",
                        "The note is dated the same week Daniel disappeared."
                    ]
                ]
            ),

            records: makeRoom(
                "RECORDS ROOM",
                "A records room containing transfer ledgers, old correspondence and boxes awaiting review.",
                [
                    [
                        "c2_transfer_ledger",
                        "Transfer Ledger",
                        "📚",
                        "A thick ledger lists documents moved in and out of the archive.",
                        "File 17-B was transferred under an authorization code rather than a person's name.",
                        "The code also appears on the empty MIRROR FILE holder from Adrian's office."
                    ],
                    [
                        "c2_redacted_index",
                        "Redacted Index",
                        "📄",
                        "An index page has several lines covered with black ink.",
                        "The visible entries include Daniel's name and a reference to five signatures.",
                        "The redaction was made after the page was copied, suggesting that another version may exist."
                    ]
                ]
            ),

            office: makeRoom(
                "ARCHIVIST'S OFFICE",
                "A small office with an old computer, a filing cabinet and personal papers.",
                [
                    [
                        "c2_mihai_contact",
                        "Mihai's Contact Card",
                        "☎️",
                        "A contact card is hidden in a desk drawer.",
                        "It lists Mihai Popescu and an address in Botoșani.",
                        "A handwritten line beneath the address reads: 'Ask Daniel about the second copy.'"
                    ],
                    [
                        "c2_appointment_log",
                        "Appointment Log",
                        "🗓️",
                        "A desk calendar contains several crossed-out appointments.",
                        "Mihai and Daniel were scheduled to meet on the same day fifteen years ago.",
                        "The appointment was cancelled, but the archive's entry book suggests both men arrived."
                    ]
                ]
            ),

            restricted: makeRoom(
                "RESTRICTED ARCHIVE",
                "A restricted room with sealed boxes and a document cabinet. The air is still and the shelves are covered in dust.",
                [
                    [
                        "c2_file17b",
                        "FILE 17-B",
                        "📁",
                        "A sealed folder bears the marking 17-B.",
                        "The folder contains a partial list of the five people involved in the Mirror Project.",
                        "The last page refers to a second location: an abandoned records office outside Cluj-Napoca."
                    ],
                    [
                        "c2_daniel_letter",
                        "Daniel's Archive Letter",
                        "✉️",
                        "A letter addressed to the archive manager is folded inside the folder.",
                        "Daniel asks that one original document be kept separate from every copy.",
                        "The letter suggests Daniel feared that someone inside the group of five would destroy the evidence."
                    ]
                ]
            )
        },

        teaser: "THE SECOND COPY LEADS TO THE MIRROR PROJECT."
    },

    case03: {
        id: "case03",
        chapter: "CASE 03",
        title: "THE MIRROR PROJECT",
        location: "Old Records Office, Cluj-Napoca",
        duration: "25 MIN",
        description: "Trace the missing records and uncover the meaning of the five signatures.",

        scenes: [
            {
                title: "THE SECOND COPY",
                text: `The archive has given Claudia a new address: an old records office on the edge of Cluj-Napoca.

The building was closed years ago. The transfer ledger suggests that a second copy of the Mirror Project documents was kept there.`
            },
            {
                title: "A BUILDING LEFT BEHIND",
                text: `Dust covers the reception desk. A faded directory still lists the rooms. Someone has recently opened the side door.

Claudia notices a fresh mark on the lock and a scrap of paper caught beneath it.`
            },
            {
                title: "THE FIVE SIGNATURES",
                text: `The five names are beginning to form a pattern. Adrian managed the business. Andrei handled the legal documents. Cristi knew the people involved. The remaining names are still partly hidden.

The Mirror Project was not a single document. It was a system of records designed to keep the group's agreement secret.`
            }
        ],

        interview: makeInterview(
            "INTERVIEW — THE FORMER CLERK",
            "DARIA IONESCU",
            "Old Records Office, Cluj-Napoca",
            [
                [
                    "Why was this records office closed?",
                    [
                        [
                            "Ask about the official closure.",
                            `The office was closed after a review. Several boxes were transferred, but the inventory was never completed.`
                        ],
                        [
                            "Ask whether anyone returned after closure.",
                            `I saw a car here twice last winter. I could not see who was inside, but the side entrance was open the following morning.`
                        ]
                    ]
                ],
                [
                    "What do you know about the Mirror Project?",
                    [
                        [
                            "Ask what the project contained.",
                            `It was a set of linked records. Some were financial, some were personal. The point was to make sure that no single copy showed the whole picture.`
                        ],
                        [
                            "Ask who had access.",
                            `Five people had authorization. Their signatures were required to open the sealed cabinet.`
                        ]
                    ]
                ],
                [
                    "Did you know Andrei Varga?",
                    [
                        [
                            "Ask about Andrei's visits.",
                            `He came here with Adrian more than once. He always asked to see the legal register, not the financial papers.`
                        ],
                        [
                            "Ask whether Andrei removed documents.",
                            `I cannot say that. The cabinet log is incomplete. You will need the original access sheet.`
                        ]
                    ]
                ]
            ]
        ),

        rooms: {
            reception: makeRoom(
                "OLD RECEPTION",
                "An abandoned reception area with a directory and an old security desk.",
                [
                    [
                        "c3_access_card",
                        "Access Card",
                        "💳",
                        "An old access card lies beneath the desk.",
                        "The card is assigned to a temporary administrator, not a named employee.",
                        "The card was used after the office was officially closed."
                    ],
                    [
                        "c3_directory",
                        "Room Directory",
                        "🗺️",
                        "A wall directory lists the rooms and their former purpose.",
                        "Room 05 is marked as a restricted document room.",
                        "The room number matches the key tag from Adrian's mansion."
                    ]
                ]
            ),

            copyroom: makeRoom(
                "COPY ROOM",
                "A paper storage room with a large printer and several empty shelves.",
                [
                    [
                        "c3_printer_log",
                        "Printer Log",
                        "🖨️",
                        "A printer log is still inside a small cabinet.",
                        "Several pages from a confidential file were printed after the office closed.",
                        "The job name is abbreviated as M-PROJECT-ORIGINAL."
                    ],
                    [
                        "c3_torn_pages",
                        "Torn Pages",
                        "📃",
                        "Small pieces of paper are scattered under a cabinet.",
                        "The fragments contain parts of names and dates.",
                        "When placed in order, the fragments reveal a reference to five separate signatures."
                    ]
                ]
            ),

            archive: makeRoom(
                "BASEMENT ARCHIVE",
                "A cool basement room containing metal cabinets and labelled boxes.",
                [
                    [
                        "c3_mirror_ledger",
                        "MIRROR Ledger",
                        "📒",
                        "A ledger is hidden behind a row of empty boxes.",
                        "It records the movement of original and duplicate documents.",
                        "One entry says the original was returned to a private residence in Pădureni."
                    ],
                    [
                        "c3_audio_tape",
                        "Audio Tape",
                        "📼",
                        "A cassette is inside a labelled envelope.",
                        "The recording mentions a meeting and the phrase 'the fifth signature'.",
                        "A second voice says: 'Daniel must never be allowed to keep the original.'"
                    ]
                ]
            ),

            meeting: makeRoom(
                "MEETING ROOM",
                "A bare meeting room with a long table and five chairs.",
                [
                    [
                        "c3_meeting_minutes",
                        "Meeting Minutes",
                        "🗒️",
                        "A page of meeting notes is stuck beneath the table.",
                        "The notes refer to a disagreement about the Mirror Project's purpose.",
                        "The initials beside the decision match two names already found in the mansion documents."
                    ],
                    [
                        "c3_signature_sheet",
                        "Signature Sheet",
                        "✍️",
                        "A signature sheet is kept inside a folder.",
                        "Four signatures are visible. The fifth section has been cut from the page.",
                        "The cut is clean and recent. The missing section may still exist elsewhere."
                    ]
                ]
            ),

            lockedroom: makeRoom(
                "RESTRICTED ROOM 05",
                "A locked room at the end of the corridor. The access card opens the outer door, but the cabinet inside remains sealed.",
                [
                    [
                        "c3_cabinet_register",
                        "Cabinet Register",
                        "🗄️",
                        "A register lists each opening of the sealed cabinet.",
                        "The cabinet was opened several times using two different authorization codes.",
                        "One code belongs to a legal representative. The register does not show who physically used it."
                    ],
                    [
                        "c3_missing_section",
                        "Missing Signature Section",
                        "📄",
                        "A folded sheet is hidden inside the cabinet's false bottom.",
                        "The sheet contains the missing fifth signature, but the name is partially obscured.",
                        "The remaining letters point to a person connected to Daniel's old home in Pădureni."
                    ]
                ]
            )
        },

        teaser: "THE ORIGINAL IS WAITING IN PĂDURENI."
    },

    case04: {
        id: "case04",
        chapter: "CASE 04",
        title: "THE LAST SECRET",
        location: "Pădureni, Botoșani County",
        duration: "20 MIN",
        description: "Find Daniel's original records and understand why he disappeared.",

        scenes: [
            {
                title: "THE ROAD TO PĂDURENI",
                text: `Claudia follows the address from the Mirror Project ledger. The road leads to Pădureni, a quiet village where Daniel once lived.

She has spent years searching for him. Now she may finally understand why he vanished.`
            },
            {
                title: "THE OLD HOUSE",
                text: `The house is locked, but the key tag marked 05 fits a small lock beside the back entrance. Inside, the furniture is covered with dust. A desk stands near the window.

Someone has been here recently. A chair has been moved, and a drawer is not fully closed.`
            },
            {
                title: "DANIEL'S MESSAGE",
                text: `Claudia finds a note in Daniel's handwriting: "If you have reached this house, the five signatures are no longer the most important thing. Find the person who kept the original safe."

The note is dated shortly before Daniel disappeared. The final answer is close, but the evidence must still be examined carefully.`
            }
        ],

        interview: makeInterview(
            "INTERVIEW — THE LOCAL CARETAKER",
            "ILIE RADU",
            "Old house, Pădureni",
            [
                [
                    "Did you know Daniel?",
                    [
                        [
                            "Ask about Daniel's visits.",
                            `I looked after the property for a while. Daniel was quiet. He said he was keeping something safe for his daughter.`
                        ],
                        [
                            "Ask when he left the village.",
                            `He left suddenly. He did not tell the neighbours where he was going. After that, a few strangers came asking about the house.`
                        ]
                    ]
                ],
                [
                    "Did anyone return after Daniel disappeared?",
                    [
                        [
                            "Ask who came to the house.",
                            `A man came more than once. He carried a leather document case and never stayed long.`
                        ],
                        [
                            "Ask whether the man left anything.",
                            `I found a sealed envelope in the shed. I did not open it. Daniel told me never to move anything with the number five on it.`
                        ]
                    ]
                ],
                [
                    "Do you know what Daniel was protecting?",
                    [
                        [
                            "Ask about the original document.",
                            `He called it the original record. He said copies could be changed, but the original would show who signed the agreement.`
                        ],
                        [
                            "Ask whether Daniel planned to return.",
                            `He said he would come back when it was safe. I have not seen him since.`
                        ]
                    ]
                ]
            ]
        ),

        rooms: {
            entrance: makeRoom(
                "ENTRANCE HALL",
                "The entrance hall is quiet. Dust covers the floor, except for a narrow path leading toward the study.",
                [
                    [
                        "c4_door_mark",
                        "Number 05 Mark",
                        "🔢",
                        "A small mark is carved beside the rear door.",
                        "The mark is the same number found on the brass key tag.",
                        "The carving is newer than the door paint, suggesting someone marked this entrance recently."
                    ],
                    [
                        "c4_family_photo",
                        "Family Photograph",
                        "🖼️",
                        "A framed photograph shows Daniel with a young Claudia.",
                        "The photograph was taken before Daniel disappeared.",
                        "A second person is reflected in the window behind them, but the reflection is too unclear to identify."
                    ]
                ]
            ),

            kitchen: makeRoom(
                "KITCHEN",
                "The kitchen has been unused for years. A calendar and a sealed envelope remain on the table.",
                [
                    [
                        "c4_old_calendar",
                        "Old Calendar",
                        "🗓️",
                        "A calendar has several dates circled in red.",
                        "The dates match the week the original Mirror Project records were transferred.",
                        "The final date is circled twice and marked with the initials M.P."
                    ],
                    [
                        "c4_sealed_letter",
                        "Sealed Letter",
                        "✉️",
                        "An envelope is hidden beneath a loose kitchen drawer.",
                        "The envelope is addressed to Claudia but was never posted.",
                        "The letter says Daniel did not disappear because he wanted to leave his family. He was trying to protect the original record."
                    ]
                ]
            ),

            study: makeRoom(
                "DANIEL'S STUDY",
                "The study contains a desk, shelves of notebooks and a locked drawer.",
                [
                    [
                        "c4_daniel_diary",
                        "Daniel's Diary",
                        "📓",
                        "A diary with Daniel's handwriting lies inside the desk.",
                        "Several entries describe the five people and the pressure surrounding the Mirror Project.",
                        "The final entry says: 'Andrei has the legal copy. Mihai has the archive key. I kept the original.'"
                    ],
                    [
                        "c4_locked_drawer",
                        "Locked Desk Drawer",
                        "🗝️",
                        "A desk drawer is locked. A small key is taped beneath the desk.",
                        "Inside is a list of dates and a reference to Room 05.",
                        "The last line reads: 'The truth must be shown together, not one page at a time.'"
                    ]
                ]
            ),

            shed: makeRoom(
                "GARDEN SHED",
                "A small shed stands behind the house. Old tools and storage boxes cover the walls.",
                [
                    [
                        "c4_storage_box",
                        "Sealed Storage Box",
                        "📦",
                        "A metal storage box is marked with the Mirror Project symbol.",
                        "The box contains an old tape and several empty document sleeves.",
                        "One sleeve has the same archive transfer code as file 17-B."
                    ],
                    [
                        "c4_cassette",
                        "Daniel's Cassette",
                        "📼",
                        "A cassette is wrapped in a piece of cloth.",
                        "Daniel recorded a message for Claudia but did not include a date.",
                        "He says the fifth signature was added after the original agreement and that the copy in the archive was altered."
                    ]
                ]
            ),

            cellar: makeRoom(
                "HIDDEN CELLAR",
                "A concealed panel behind the shelves opens onto a small cellar. A metal case rests on a table.",
                [
                    [
                        "c4_mirror_original",
                        "Original MIRROR Record",
                        "📁",
                        "A metal case contains the original Mirror Project record.",
                        "The document contains all five signatures and the original agreement.",
                        "The original shows that the public copy was altered. It also confirms that Daniel tried to expose the changes, not conceal them."
                    ],
                    [
                        "c4_final_photo",
                        "Photograph of the Five",
                        "📷",
                        "A photograph shows all five people standing outside the old records office.",
                        "The five people are Adrian, Andrei, Cristi, Mihai and Daniel.",
                        "On the back Daniel wrote: 'One of them changed the copy. One of them kept the truth. Do not confuse the two.'"
                    ]
                ]
            )
        },

        teaser: "THE LAST SECRET HAS BEEN FOUND."
    }
};

/* =====================================================
   SECRET FILES AND EVIDENCE CONNECTIONS
===================================================== */

const secretFiles = [
    {
        id: "file_daniel",
        title: "FILE 001 — DANIEL",
        description: "Claudia's missing father.",
        requirements: ["c1_torn_photo", "c4_daniel_diary"],
        content: "Daniel was connected to the Mirror Project and kept the original record. His disappearance was linked to his attempt to preserve the unaltered evidence."
    },
    {
        id: "file_five",
        title: "FILE 002 — FIVE SIGNATURES",
        description: "The agreement involving five people.",
        requirements: ["c1_torn_photo", "c1_financial_agreement"],
        content: "The photograph and the incomplete agreement confirm that five people were connected to the project. The final signature was removed from the copy."
    },
    {
        id: "file_mirror",
        title: "FILE 003 — MIRROR PROJECT",
        description: "The hidden project and its records.",
        requirements: ["c1_mirror_holder", "c2_transfer_ledger"],
        content: "MIRROR was a system of linked records. Copies were stored in different places so that no single file showed the entire agreement."
    },
    {
        id: "file_andrei",
        title: "FILE 004 — ANDREI VARGA",
        description: "Adrian's lawyer and legal representative.",
        requirements: ["c1_visitor_register", "c1_financial_agreement", "c3_cabinet_register"],
        content: "Andrei had access to legal records and visited the mansion. The evidence raises serious questions about his role, but the final record is needed before Claudia can reach a conclusion."
    },
    {
        id: "file_mihai",
        title: "FILE 005 — MIHAI POPESCU",
        description: "The archivist connected to file 17-B.",
        requirements: ["c2_mihai_contact", "c2_file17b"],
        content: "Mihai worked with the archive records and knew Daniel. His role was to keep one copy safe, but his exact actions remain unclear."
    },
    {
        id: "file_second_copy",
        title: "FILE 006 — THE SECOND COPY",
        description: "The records office and its transfer history.",
        requirements: ["c3_mirror_ledger", "c3_signature_sheet"],
        content: "The second copy was incomplete. Its transfer history leads to Daniel's old house in Pădureni."
    },
    {
        id: "file_last_secret",
        title: "FILE 007 — THE LAST SECRET",
        description: "The original record and Daniel's final message.",
        requirements: ["c4_mirror_original", "c4_final_photo"],
        content: "The original record establishes what was changed and who had access. Daniel's final message explains why he kept it hidden."
    }
];

const connectionRules = [
    {
        clues: ["c1_torn_photo", "c1_financial_agreement"],
        title: "THE FIVE SIGNATURES",
        result: "The photograph and the financial agreement confirm that five people were connected to the same arrangement."
    },
    {
        clues: ["c1_mirror_holder", "c1_warning_letter"],
        title: "THE MISSING ORIGINAL",
        result: "The empty holder and the warning letter suggest that the original document was deliberately moved."
    },
    {
        clues: ["c1_visitor_register", "c1_visitor_receipt"],
        title: "THE UNCONFIRMED VISITOR",
        result: "The register and receipt show that the visitor timeline is incomplete. They do not identify the visitor by themselves."
    },
    {
        clues: ["c2_transfer_ledger", "c2_file17b"],
        title: "FILE 17-B TRANSFER",
        result: "The transfer ledger and sealed folder connect the archive to the Mirror Project records."
    },
    {
        clues: ["c2_mihai_contact", "c2_appointment_log"],
        title: "MIHAI AND DANIEL",
        result: "The contact card and appointment log confirm that Mihai and Daniel met at the archive."
    },
    {
        clues: ["c3_mirror_ledger", "c3_signature_sheet"],
        title: "THE SECOND COPY",
        result: "The ledger and signature sheet show that the second copy was incomplete and that one section was removed."
    },
    {
        clues: ["c3_audio_tape", "c3_meeting_minutes"],
        title: "THE SECRET MEETING",
        result: "The recording and minutes point to a disagreement about the purpose of the Mirror Project."
    },
    {
        clues: ["c4_daniel_diary", "c4_mirror_original"],
        title: "DANIEL KEPT THE ORIGINAL",
        result: "Daniel's diary and the original record show why he kept the document away from the archive copies."
    },
    {
        clues: ["c4_final_photo", "c1_torn_photo"],
        title: "THE FIVE PEOPLE IDENTIFIED",
        result: "The two photographs together identify the group connected to the Mirror Project."
    }
];

/* =====================================================
   GENERAL HELPERS
===================================================== */

function getActivePart() {
    return parts[state.activePart];
}

function getPartClues(partId = state.activePart) {
    const part = parts[partId];

    return part && part.rooms
        ? Object.values(part.rooms).flatMap(room => room.clues)
        : [];
}

function getCollectedForPart(partId = state.activePart) {
    const ids = getPartClues(partId).map(clue => clue.id);

    return state.collectedEvidence.filter(
        id => ids.includes(id)
    ).length;
}

function getAllClues() {
    return Object.keys(parts).flatMap(
        id => getPartClues(id)
    );
}

function findClue(id) {
    return getAllClues().find(clue => clue.id === id);
}

function getNextPartId(partId = state.activePart) {
    const index = PART_ORDER.indexOf(partId);

    return index >= 0 && index < PART_ORDER.length - 1
        ? PART_ORDER[index + 1]
        : null;
}

/* =====================================================
   INTERFACE HELPERS
===================================================== */

function showScreen(screenId) {
    document.querySelectorAll(".screen").forEach(screen => {
        screen.classList.remove("active");
    });

    const target = document.getElementById(screenId);

    if (!target) {
        console.error("Screen not found:", screenId);
        return;
    }

    target.classList.add("active");

    closeExamination(false);
    hideJournal();

    document.getElementById("case-complete")
        .classList.add("hidden");

    state.screen = screenId;

    if (["story", "interview", "exploration"].includes(screenId)) {
        state.resumeScreen = screenId;
    }

    autoSave();
}

function showMessage(message) {
    const box = document.getElementById("message");

    if (!box) return;

    box.textContent = message;
    box.classList.remove("hidden");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        box.classList.add("hidden");
    }, 2600);
}

/* =====================================================
   DEVICE SELECTION AND MAIN MENU
===================================================== */

function chooseDevice(device) {
    if (device !== "computer" && device !== "phone") {
        return;
    }

    currentDevice = device;

    safeSet(DEVICE_KEY, device);

    document.body.classList.toggle(
        "phone-mode",
        device === "phone"
    );

    showScreen("menu");

    showMessage(device.toUpperCase() + " MODE SELECTED");
}

function updateMenu() {
    const button = document.getElementById("continue-button");

    if (button) {
        button.classList.toggle("hidden", !readAutoSave());
    }
}

function openSettings() {
    showScreen("settings");
}

function startGame() {
    if (state.gameStarted && state.collectedEvidence.length > 0) {
        if (!confirm("Start a new game? Your current autosave will be replaced.")) {
            return;
        }
    }

    state = createNewState();

    currentRoom = null;
    currentClue = null;
    selectedEvidence = [];

    state.gameStarted = true;

    startPart("prologue");
}

function continueStory() {
    const saved = readAutoSave();

    if (!saved) {
        showMessage("NO SAVED GAME FOUND.");
        return;
    }

    restoreState(saved);
}

function startPart(partId) {
    const part = parts[partId];

    if (!part) return;

    if (!state.unlockedParts.includes(partId)) {
        showMessage("THIS CHAPTER IS LOCKED.");
        return;
    }

    state.gameStarted = true;
    state.activePart = partId;
    state.sceneIndex = 0;
    state.interviewIndex = 0;
    state.interviewAnswers = {};
    state.currentRoomId = null;
    state.caseCompletedScreen = false;

    currentRoom = null;
    currentClue = null;

    showScreen("story");
    displayScene();
    autoSave();
}

/* =====================================================
   STORY SYSTEM — SAME STORY PANEL IN EVERY CHAPTER
===================================================== */

function displayScene() {
    const part = getActivePart();

    if (!part) return;

    const scene = part.scenes[state.sceneIndex];

    if (!scene) {
        finishStoryPart();
        return;
    }

    document.getElementById("chapter").textContent =
        part.chapter;

    document.getElementById("story-title").textContent =
        scene.title;

    document.getElementById("story-text").textContent =
        scene.text;

    document.getElementById("story-next").textContent =
        "CONTINUE";

    showScreen("story");
    autoSave();
}

function nextScene() {
    const part = getActivePart();

    if (!part) return;

    if (state.sceneIndex < part.scenes.length - 1) {
        state.sceneIndex++;
        displayScene();
    } else {
        finishStoryPart();
    }

    autoSave();
}

function finishStoryPart() {
    const part = getActivePart();

    if (!part) return;

    if (!state.completedParts.includes(part.id)) {
        state.completedParts.push(part.id);
    }

    if (part.id === "prologue") {
        if (!state.unlockedParts.includes("case01")) {
            state.unlockedParts.push("case01");
        }

        showMessage("PROLOGUE COMPLETED — CASE 01 UNLOCKED.");

        startPart("case01");
        return;
    }

    if (part.interview) {
        startInterview();
    } else {
        beginInvestigation();
    }

    autoSave();
}

/* =====================================================
   INTERVIEW SYSTEM
===================================================== */

function startInterview() {
    const part = getActivePart();

    if (!part || !part.interview) {
        beginInvestigation();
        return;
    }

    state.interviewIndex = 0;
    interviewAnswerShown = false;

    document.getElementById("interview-chapter").textContent =
        part.chapter + " — " + part.title;

    document.getElementById("interview-title").textContent =
        part.interview.title;

    document.getElementById("interview-location").textContent =
        "Location: " + part.interview.location;

    document.getElementById("interview-finish")
        .classList.add("hidden");

    showScreen("interview");
    displayInterview();
}

function displayInterview() {
    const part = getActivePart();

    if (!part || !part.interview) return;

    const question =
        part.interview.questions[state.interviewIndex];

    if (!question) {
        finishInterview();
        return;
    }

    interviewAnswerShown = false;

    const choices = document.getElementById("choices");

    choices.innerHTML = "";

    document.getElementById("interview-finish")
        .classList.add("hidden");

    const savedIndex =
        state.interviewAnswers[state.interviewIndex];

    if (
        Number.isInteger(savedIndex) &&
        question.answers[savedIndex]
    ) {
        renderInterviewResponse(
            question.answers[savedIndex]
        );

        return;
    }

    document.getElementById("speaker").textContent =
        "CLAUDIA";

    document.getElementById("dialogue").textContent =
        question.question;

    question.answers.forEach((answer, index) => {
        const button = document.createElement("button");

        button.textContent = answer.text;

        button.addEventListener("click", () => {
            showInterviewAnswer(answer, index);
        });

        choices.appendChild(button);
    });

    autoSave();
}

function showInterviewAnswer(answer, index) {
    if (interviewAnswerShown) return;

    state.interviewAnswers[state.interviewIndex] = index;

    renderInterviewResponse(answer);
    autoSave();
}

function renderInterviewResponse(answer) {
    interviewAnswerShown = true;

    const part = getActivePart();

    document.getElementById("speaker").textContent =
        part.interview.speaker;

    document.getElementById("dialogue").textContent =
        answer.response;

    const choices = document.getElementById("choices");

    choices.innerHTML = "";

    const button = document.createElement("button");

    const last =
        state.interviewIndex >= part.interview.questions.length - 1;

    button.textContent = last
        ? "FINISH INTERVIEW"
        : "NEXT QUESTION";

    button.addEventListener("click", () => {
        if (last) {
            finishInterview();
        } else {
            state.interviewIndex++;
            displayInterview();
        }
    });

    choices.appendChild(button);
    autoSave();
}

function finishInterview() {
    const part = getActivePart();

    document.getElementById("speaker").textContent =
        "CLAUDIA";

    document.getElementById("dialogue").textContent =
        "The interview is over. Claudia has a few new leads, but she needs physical evidence before drawing conclusions.";

    document.getElementById("choices").innerHTML = "";

    document.getElementById("interview-finish")
        .classList.remove("hidden");

    document.getElementById("interview-finish").textContent =
        "BEGIN INVESTIGATION";

    state.interviewIndex =
        part.interview.questions.length;

    autoSave();
}

/* =====================================================
   INVESTIGATION AND ROOM NAVIGATION
===================================================== */

function beginInvestigation() {
    const part = getActivePart();

    if (!part || !part.rooms) {
        showMessage("NO INVESTIGATION IS AVAILABLE IN THIS PART.");
        return;
    }

    currentRoom = null;
    state.currentRoomId = null;

    updateExplorationHeader();
    renderRooms();
    showScreen("exploration");
    autoSave();
}

function updateExplorationHeader() {
    const part = getActivePart();

    document.getElementById("case-label").textContent =
        part.chapter;

    document.getElementById("case-title").textContent =
        part.title;

    document.getElementById("case-location").textContent =
        part.location;

    document.getElementById("investigation-instruction").textContent =
        "Choose a room. Examine objects carefully, search for hidden details and collect all ten pieces of evidence.";

    updateEvidenceCounter();
}

function renderRooms() {
    const part = getActivePart();

    const grid = document.getElementById("room-grid");

    grid.innerHTML = "";

    document.getElementById("room-details")
        .classList.add("hidden");

    grid.classList.remove("hidden");

    Object.entries(part.rooms).forEach(([roomId, room]) => {
        const roomKey = part.id + ":" + roomId;

        const card = document.createElement("button");

        card.className = "room-card";

        const title = document.createElement("h3");
        title.textContent = room.title;

        const description = document.createElement("p");
        description.textContent = room.description;

        const status = document.createElement("span");

        status.className = "room-status";

        status.textContent =
            state.investigatedRooms.includes(roomKey)
                ? "INVESTIGATED"
                : "NOT INVESTIGATED";

        card.append(title, description, status);

        card.addEventListener("click", () => {
            openRoom(roomId);
        });

        grid.appendChild(card);
    });

    updateEvidenceCounter();
}

function openRoom(roomId) {
    const part = getActivePart();

    const room = part && part.rooms[roomId];

    if (!room) return;

    currentRoom = roomId;
    state.currentRoomId = roomId;

    const roomKey = part.id + ":" + roomId;

    if (!state.investigatedRooms.includes(roomKey)) {
        state.investigatedRooms.push(roomKey);
    }

    document.getElementById("room-grid")
        .classList.add("hidden");

    document.getElementById("room-details")
        .classList.remove("hidden");

    document.getElementById("room-title").textContent =
        room.title;

    document.getElementById("room-text").textContent =
        room.description;

    const list = document.getElementById("room-clues");

    list.innerHTML = "";

    room.clues.forEach(clue => {
        const collected =
            state.collectedEvidence.includes(clue.id);

        const button = document.createElement("button");

        button.className =
            "clue-button" + (collected ? " collected" : "");

        button.textContent =
            (collected ? "✓ " : "＋ ") + clue.title;

        button.addEventListener("click", () => {
            examineClue(clue);
        });

        list.appendChild(button);
    });

    autoSave();
}

function closeRoom() {
    currentRoom = null;
    state.currentRoomId = null;

    document.getElementById("room-details")
        .classList.add("hidden");

    document.getElementById("room-grid")
        .classList.remove("hidden");

    autoSave();
}

/* =====================================================
   OBJECT EXAMINATION
===================================================== */

function examineClue(clue) {
    currentClue = clue;

    objectRotation = 0;
    objectZoom = 1;

    document.getElementById("exam-title").textContent =
        clue.title;

    document.getElementById("object-symbol").textContent =
        clue.symbol || "?";

    document.getElementById("exam-description").textContent =
        clue.description;

    document.getElementById("exam-detail").textContent =
        clue.detail;

    document.getElementById("hidden-detail").textContent =
        clue.hidden;

    document.getElementById("hidden-detail")
        .classList.add("hidden");

    document.getElementById("object-visual").style.transform =
        "rotate(0deg) scale(1)";

    document.getElementById("reveal-button")
        .classList.remove("hidden");

    const collected =
        state.collectedEvidence.includes(clue.id);

    document.getElementById("collect-button")
        .classList.toggle("hidden", collected);

    document.getElementById("collected-message")
        .classList.toggle("hidden", !collected);

    document.getElementById("examination")
        .classList.remove("hidden");
}

function rotateObject() {
    objectRotation = (objectRotation + 90) % 360;

    document.getElementById("object-visual").style.transform =
        `rotate(${objectRotation}deg) scale(${objectZoom})`;
}

function zoomObject() {
    objectZoom = objectZoom === 1 ? 1.25 : 1;

    document.getElementById("object-visual").style.transform =
        `rotate(${objectRotation}deg) scale(${objectZoom})`;
}

function revealDetail() {
    if (!currentClue) return;

    document.getElementById("hidden-detail")
        .classList.remove("hidden");

    document.getElementById("reveal-button")
        .classList.add("hidden");
}

function closeExamination(clearClue = true) {
    const overlay = document.getElementById("examination");

    if (overlay) {
        overlay.classList.add("hidden");
    }

    if (clearClue) {
        currentClue = null;
    }
}

function collectClue() {
    if (!currentClue) return;

    if (state.collectedEvidence.includes(currentClue.id)) {
        showMessage("THIS EVIDENCE IS ALREADY IN YOUR JOURNAL.");
        return;
    }

    const title = currentClue.title;

    state.collectedEvidence.push(currentClue.id);

    unlockSecretFiles();

    closeExamination();
    updateEvidenceCounter();
    updateJournal();

    showMessage("EVIDENCE COLLECTED: " + title);

    if (currentRoom) {
        openRoom(currentRoom);
    }

    autoSave();
    checkCaseCompletion();
}

function updateEvidenceCounter() {
    const counter = document.getElementById("evidence-count");

    if (!counter) return;

    counter.textContent =
        state.activePart === "prologue"
            ? "0 / 10"
            : getCollectedForPart() + " / " + EVIDENCE_PER_CASE;
}


function checkCaseCompletion() {
    const part = getActivePart();

    if (!part || !part.rooms) {
        return;
    }

    const collected = getCollectedForPart(part.id);

    if (collected < EVIDENCE_PER_CASE) {
        return;
    }

    // Mark the case as completed only once.
    if (!state.completedParts.includes(part.id)) {
        state.completedParts.push(part.id);
    }

    // Unlock the next chapter.
    const next = getNextPartId(part.id);

    if (next && !state.unlockedParts.includes(next)) {
        state.unlockedParts.push(next);
    }

    // Always display the completion screen.
    state.caseCompletedScreen = true;

    autoSave();
    showCompletedCaseScreen();
}


function continueAfterCase() {
    document.getElementById("case-complete")
        .classList.add("hidden");

    const next = getNextPartId();

    if (!next) {
        state.caseCompletedScreen = false;

        showMessage("VENGER: THE LAST SECRET — STORY COMPLETED.");

        showScreen("menu");
        autoSave();

        return;
    }

    state.caseCompletedScreen = false;

    startPart(next);
}

function backToMainMenu() {
    document.getElementById("case-complete")
        .classList.add("hidden");

    state.caseCompletedScreen = true;

    showScreen("menu");
    updateMenu();
    autoSave();
}

/* =====================================================
   EVIDENCE JOURNAL
===================================================== */

function toggleJournal() {
    const journal = document.getElementById("journal");

    if (journal.classList.contains("hidden")) {
        updateJournal();
        journal.classList.remove("hidden");
    } else {
        journal.classList.add("hidden");
    }
}

function hideJournal() {
    const journal = document.getElementById("journal");

    if (journal) {
        journal.classList.add("hidden");
    }
}

function updateJournal() {
    const count = document.getElementById("journal-count");
    const list = document.getElementById("journal-list");

    if (!count || !list) return;

    count.textContent =
        "Collected evidence: " + state.collectedEvidence.length;

    list.innerHTML = "";

    state.collectedEvidence.forEach(id => {
        const clue = findClue(id);

        if (!clue) return;

        const entry = document.createElement("div");
        entry.className = "journal-entry";

        const title = document.createElement("strong");
        title.textContent = clue.title;

        const description = document.createElement("p");
        description.textContent = clue.detail;

        entry.append(title, description);

        list.appendChild(entry);
    });

    if (state.collectedEvidence.length === 0) {
        list.innerHTML =
            '<p class="muted">No evidence collected yet.</p>';
    }
}

/* =====================================================
   CHAPTER MENU
===================================================== */

function openChapters() {
    const container = document.getElementById("chapter-list");

    container.innerHTML = "";

    Object.values(parts).forEach(part => {
        const unlocked =
            state.unlockedParts.includes(part.id);

        const completed =
            state.completedParts.includes(part.id);

        const card = document.createElement("div");

        card.className =
            "chapter-card" + (unlocked ? "" : " locked");

        const info = document.createElement("div");

        const title = document.createElement("h3");

        title.textContent = unlocked
            ? part.chapter + " — " + part.title
            : "LOCKED CHAPTER";

        const description = document.createElement("p");

        description.textContent = unlocked
            ? part.location + " — " + part.description
            : "Complete the previous part to unlock this chapter.";

        info.append(title, description);

        const status = document.createElement("span");

        status.className = "chapter-state";

        status.textContent = completed
            ? "COMPLETED"
            : unlocked
                ? part.duration + " — UNLOCKED"
                : "LOCKED";

        card.append(info, status);

        if (unlocked) {
            card.tabIndex = 0;

            card.addEventListener("click", () => {
                startPart(part.id);
            });
        }

        container.appendChild(card);
    });

    showScreen("chapters");
}

/* =====================================================
   SECRET FILES
===================================================== */

function unlockSecretFiles() {
    secretFiles.forEach(file => {
        const ready = file.requirements.every(id =>
            state.collectedEvidence.includes(id)
        );

        if (
            ready &&
            !state.unlockedFiles.includes(file.id)
        ) {
            state.unlockedFiles.push(file.id);

            showMessage(file.title + " UNLOCKED.");
        }
    });
}

function openSecretFiles() {
    unlockSecretFiles();

    const container =
        document.getElementById("secret-file-list");

    container.innerHTML = "";

    secretFiles.forEach(file => {
        const unlocked =
            state.unlockedFiles.includes(file.id);

        const card = document.createElement("div");

        card.className =
            "file-card" + (unlocked ? "" : " locked");

        const title = document.createElement("h3");

        title.textContent = unlocked
            ? file.title
            : "CLASSIFIED FILE";

        const description = document.createElement("p");

        description.textContent = unlocked
            ? file.description
            : "Find the required evidence to unlock this file.";

        card.append(title, description);

        const status = document.createElement("span");

        status.className = "file-status";

        if (unlocked) {
            const content = document.createElement("p");

            content.textContent = file.content;

            status.textContent = "UNLOCKED";

            card.append(content, status);
        } else {
            status.textContent = "LOCKED";
            card.appendChild(status);
        }

        container.appendChild(card);
    });

    showScreen("secret-files");
}

/* =====================================================
   EVIDENCE BOARD
===================================================== */

function openEvidenceBoard() {
    selectedEvidence = [];

    renderEvidenceBoard();
    renderConnections();
    updateSelectedEvidence();

    showScreen("evidence-board");
}

function renderEvidenceBoard() {
    const container =
        document.getElementById("evidence-board-list");

    container.innerHTML = "";

    state.collectedEvidence.forEach(id => {
        const clue = findClue(id);

        if (!clue) return;

        const card = document.createElement("div");

        card.className = "evidence-card";
        card.dataset.id = id;

        const title = document.createElement("h3");
        title.textContent = clue.title;

        const description = document.createElement("p");
        description.textContent = clue.description;

        card.append(title, description);

        card.addEventListener("click", () => {
            toggleEvidenceSelection(id, card);
        });

        container.appendChild(card);
    });

    if (state.collectedEvidence.length === 0) {
        container.innerHTML =
            '<p class="muted">Collect evidence during investigations to add it to this board.</p>';
    }
}

function toggleEvidenceSelection(id, card) {
    if (selectedEvidence.includes(id)) {
        selectedEvidence = selectedEvidence.filter(
            item => item !== id
        );

        card.classList.remove("selected");
    } else {
        if (selectedEvidence.length >= 2) {
            showMessage("SELECT ONLY TWO CLUES.");
            return;
        }

        selectedEvidence.push(id);
        card.classList.add("selected");
    }

    updateSelectedEvidence();
}

function updateSelectedEvidence() {
    const target = document.getElementById("selected-evidence");

    if (!target) return;

    const names = selectedEvidence.map(id => {
        const clue = findClue(id);

        return clue ? clue.title : id;
    });

    target.textContent = names.length
        ? names.join(" + ")
        : "No clues selected.";
}

function connectEvidence() {
    if (selectedEvidence.length !== 2) {
        showMessage("SELECT TWO CLUES FIRST.");
        return;
    }

    const rule = connectionRules.find(item =>
        item.clues.every(id =>
            selectedEvidence.includes(id)
        )
    );

    if (!rule) {
        showMessage("NO CONFIRMED CONNECTION YET. KEEP INVESTIGATING.");
        return;
    }

    if (state.connections.includes(rule.title)) {
        showMessage("THIS CONNECTION HAS ALREADY BEEN DISCOVERED.");
        return;
    }

    state.connections.push(rule.title);

    showMessage("NEW CONNECTION: " + rule.title);

    renderConnections();
    autoSave();
}

function renderConnections() {
    const container =
        document.getElementById("discovered-connections");

    if (!container) return;

    container.innerHTML = "";

    const found = connectionRules.filter(rule =>
        state.connections.includes(rule.title)
    );

    if (found.length === 0) {
        container.innerHTML =
            '<p class="muted">No connections discovered yet.</p>';

        return;
    }

    found.forEach(rule => {
        const entry = document.createElement("div");

        entry.className = "connection-entry";

        const title = document.createElement("strong");
        title.textContent = rule.title;

        const text = document.createElement("p");
        text.textContent = rule.result;

        entry.append(title, text);

        container.appendChild(entry);
    });
}

/* =====================================================
   SAVE SYSTEM — AUTOSAVE + THREE MANUAL SLOTS
===================================================== */

function buildSaveData() {
    state.savedAt = new Date().toISOString();

    return JSON.parse(JSON.stringify(state));
}

function autoSave() {
    if (!state || !state.gameStarted) return;

    const ok = safeSet(
        AUTO_SAVE_KEY,
        JSON.stringify(buildSaveData())
    );

    const status = document.getElementById("autosave-status");

    if (status) {
        status.textContent = ok
            ? "AUTOSAVE SAVED"
            : "AUTOSAVE FAILED";
    }

    updateMenu();
}

function readAutoSave() {
    try {
        const raw = safeGet(AUTO_SAVE_KEY);

        if (!raw) return null;

        const data = JSON.parse(raw);

        return data && data.version === SAVE_VERSION
            ? data
            : null;
    } catch (error) {
        console.error("Autosave could not be read:", error);
        return null;
    }
}

function openSaveMenu() {
    renderSaveSlots();
    showScreen("save-menu");
}

function renderSaveSlots() {
    const container = document.getElementById("save-slots");

    container.innerHTML = "";

    for (let slot = 1; slot <= 3; slot++) {
        let data = null;

        try {
            const raw = safeGet(SAVE_SLOT_PREFIX + slot);

            data = raw ? JSON.parse(raw) : null;
        } catch (error) {
            data = null;
        }

        const card = document.createElement("div");

        card.className = "save-slot";

        const info = document.createElement("div");

        const title = document.createElement("h3");

        title.textContent = "SAVE SLOT " + slot;

        const detail = document.createElement("p");

        if (data && data.version === SAVE_VERSION) {
            const part = parts[data.activePart];

            const date = data.savedAt
                ? new Date(data.savedAt).toLocaleString()
                : "Unknown date";

            detail.textContent =
                (part ? part.title : "Unknown chapter") +
                " — " + date;
        } else {
            detail.textContent = "EMPTY SLOT";
        }

        info.append(title, detail);

        const actions = document.createElement("div");

        actions.className = "save-actions";

        const saveButton = document.createElement("button");

        saveButton.textContent = "SAVE";
        saveButton.disabled = !state.gameStarted;

        saveButton.addEventListener("click", () => {
            saveToSlot(slot);
        });

        const loadButton = document.createElement("button");

        loadButton.textContent = "LOAD";
        loadButton.disabled =
            !data || data.version !== SAVE_VERSION;

        loadButton.addEventListener("click", () => {
            loadFromSlot(slot);
        });

        const deleteButton = document.createElement("button");

        deleteButton.className = "secondary-button";
        deleteButton.textContent = "DELETE";
        deleteButton.disabled = !data;

        deleteButton.addEventListener("click", () => {
            deleteSaveSlot(slot);
        });

        actions.append(saveButton, loadButton, deleteButton);

        card.append(info, actions);

        container.appendChild(card);
    }
}

function saveToSlot(slot) {
    if (!state.gameStarted) {
        showMessage("START A GAME BEFORE SAVING.");
        return;
    }

    const ok = safeSet(
        SAVE_SLOT_PREFIX + slot,
        JSON.stringify(buildSaveData())
    );

    if (!ok) {
        showMessage("SAVE FAILED. CHECK BROWSER STORAGE.");
        return;
    }

    autoSave();
    renderSaveSlots();

    showMessage("GAME SAVED IN SLOT " + slot + ".");
}

function loadFromSlot(slot) {
    try {
        const raw = safeGet(SAVE_SLOT_PREFIX + slot);

        if (!raw) {
            showMessage("THIS SLOT IS EMPTY.");
            return;
        }

        const data = JSON.parse(raw);

        if (!data || data.version !== SAVE_VERSION) {
            showMessage("THIS SAVE IS NOT COMPATIBLE.");
            return;
        }

        restoreState(data);

        showMessage("SAVE SLOT " + slot + " LOADED.");
    } catch (error) {
        console.error("Save load failed:", error);

        showMessage("COULD NOT LOAD THIS SAVE.");
    }
}

function deleteSaveSlot(slot) {
    if (!confirm("Delete save slot " + slot + "?")) {
        return;
    }

    try {
        localStorage.removeItem(SAVE_SLOT_PREFIX + slot);
    } catch (error) {
        showMessage("COULD NOT DELETE SAVE.");
        return;
    }

    renderSaveSlots();

    showMessage("SAVE SLOT DELETED.");
}

function restoreState(data) {
    if (
        !data ||
        data.version !== SAVE_VERSION ||
        !parts[data.activePart]
    ) {
        showMessage("SAVE DATA IS INVALID.");
        return;
    }

    state = {
        ...createNewState(),
        ...data
    };

    state.gameStarted = true;

    currentRoom = state.currentRoomId;
    currentClue = null;
    selectedEvidence = [];

    updateMenu();
    updateJournal();
    updateEvidenceCounter();

    if (state.caseCompletedScreen) {
        showCompletedCaseScreen();
        return;
    }

    const resumeScreen =
        state.resumeScreen || state.screen;

    if (resumeScreen === "interview") {
        startInterviewAtSavedPosition();
        return;
    }

    if (resumeScreen === "exploration") {
        updateExplorationHeader();
        renderRooms();
        showScreen("exploration");

        if (state.currentRoomId) {
            openRoom(state.currentRoomId);
        }

        return;
    }

    if (resumeScreen === "story") {
        showScreen("story");
        displayScene();
        return;
    }

    showScreen("menu");
}

function startInterviewAtSavedPosition() {
    const part = getActivePart();

    if (!part || !part.interview) {
        beginInvestigation();
        return;
    }

    document.getElementById("interview-chapter").textContent =
        part.chapter + " — " + part.title;

    document.getElementById("interview-title").textContent =
        part.interview.title;

    document.getElementById("interview-location").textContent =
        "Location: " + part.interview.location;

    showScreen("interview");

    if (state.interviewIndex >= part.interview.questions.length) {
        finishInterview();
    } else {
        displayInterview();
    }
}

function showCompletedCaseScreen() {
    const part = getActivePart();

    if (!part) return;

    const nextPartId = getNextPartId(part.id);

    document.getElementById("complete-label").textContent =
        part.chapter;

    document.getElementById("complete-title").textContent =
        part.title;

    document.getElementById("complete-text").textContent =
        "All ten pieces of evidence have been collected. This investigation is complete.";

    document.getElementById("complete-teaser").textContent =
        part.teaser || "THE INVESTIGATION CONTINUES.";

    document.getElementById("complete-continue").textContent =
        nextPartId
            ? "CONTINUE STORY"
            : "RETURN TO MAIN MENU";

    document.getElementById("case-complete")
        .classList.remove("hidden");

    state.caseCompletedScreen = true;

    autoSave();
}

/* =====================================================
   TEXT SETTINGS, KEYBOARD AND INITIALIZATION
===================================================== */

function changeTextSize() {
    textSize = textSize >= 20
        ? 14
        : textSize + 2;

    document.querySelectorAll(".story-box p").forEach(element => {
        element.style.fontSize = textSize + "px";
    });

    showMessage("STORY TEXT SIZE: " + textSize + "PX");
}

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeExamination();
        hideJournal();

        document.getElementById("case-complete")
            .classList.add("hidden");
    }

    if (event.key.toLowerCase() === "j") {
        const exploration =
            document.getElementById("exploration");

        if (exploration.classList.contains("active")) {
            toggleJournal();
        }
    }
});

function initializeGame() {
    currentDevice = safeGet(DEVICE_KEY);

    if (currentDevice === "phone" || currentDevice === "computer") {
        document.body.classList.toggle(
            "phone-mode",
            currentDevice === "phone"
        );

        showScreen("menu");
    } else {
        showScreen("device-select");
    }

    updateMenu();
    updateJournal();
    updateEvidenceCounter();
}

window.addEventListener("beforeunload", autoSave);

document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
        autoSave();
    }
});

initializeGame();
