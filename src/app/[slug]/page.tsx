import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ComponentType } from "react";
import { TOOLS, getToolBySlug } from "@/config/tools";
import { SITE_URL } from "@/lib/site";
import { ToolLayout } from "@/components/tools/ToolLayout";
import { JsonFormatter } from "@/components/tools/JsonFormatter";
import {
  Base64EncoderDecoder,
  CssFormatter,
  CssMinifier,
  CsvToJson,
  HtmlFormatter,
  JavascriptFormatter,
  JavascriptMinifier,
  JsonMinifier,
  JsonToCsv,
  JsonToTypeScript,
  JsonToYaml,
  JsonValidator,
  JwtDecoder,
  MarkdownTableGenerator,
  SqlFormatter,
  UrlEncoderDecoder,
  XmlFormatter,
  YamlToJson,
} from "@/components/tools/developer/TextTools";
import {
  CronExpressionGenerator,
  DiffChecker,
  NumberBaseConverter,
  PxToRemConverter,
  RegexTester,
  UnixTimestampConverter,
  UuidGenerator,
} from "@/components/tools/developer/AnalyzerTools";
import {
  BoxShadowGenerator,
  CssGradientGenerator,
} from "@/components/tools/developer/CssGenerators";
import {
  BinaryToText,
  CaseConverter,
  CharacterCounter,
  FindReplaceText,
  MarkdownEditor,
  MarkdownToHtml,
  ReadingTimeCalculator,
  RemoveDuplicateLines,
  RemoveExtraSpaces,
  RemoveLineBreaks,
  SlugGenerator,
  SortLines,
  TextToBinary,
  WordCounter,
} from "@/components/tools/text/TextTools";
import {
  FileHashChecker,
  HashGenerator,
  Md5Generator,
  PasswordGenerator,
  PasswordStrengthChecker,
  RandomNumberGenerator,
  RandomStringGenerator,
  Sha256Generator,
} from "@/components/tools/security/SecurityTools";
import {
  AreaConverter,
  AspectRatioCalculatorTool,
  ColorConverterTool,
  DataStorageConverter,
  DecimalToFractionTool,
  FractionToDecimalTool,
  HexToRgbTool,
  LengthConverter,
  NumberToWordsTool,
  RgbToHexTool,
  RomanNumeralConverter,
  TemperatureConverter,
  UnitConverter,
  VolumeConverter,
  WeightConverter,
} from "@/components/tools/utilities/ConverterTools";
import {
  AgeCalculator,
  AverageCalculator,
  BmiCalculator,
  DateDifferenceCalculator,
  DiscountCalculator,
  PercentageCalculator,
  PercentageChangeCalculator,
  TipCalculator,
} from "@/components/tools/utilities/CalculatorTools";
import {
  ColorContrastChecker,
  ColorPaletteGenerator,
} from "@/components/tools/design/ColorTools";
import { QrGenerator } from "@/components/tools/QrGenerator";
import { ImageConverter } from "@/components/tools/ImageConverter";
import {
  PngToJpgConverter,
  JpgToPngConverter,
  WebpToPngConverter,
} from "@/components/tools/image/FormatConverters";
import { ImageCompressor } from "@/components/tools/image/ImageCompressor";
import { ImageResizer } from "@/components/tools/image/ImageResizer";
import { ImageCropper } from "@/components/tools/image/ImageCropper";
import { RotateFlipImage } from "@/components/tools/image/RotateFlipImage";
import { FaviconGenerator } from "@/components/tools/image/FaviconGenerator";
import { ImageToBase64 } from "@/components/tools/image/ImageToBase64";
import {
  BackgroundRemover,
  BackgroundColorChanger,
  PngBackgroundRemover,
} from "@/components/tools/image/BackgroundTools";
import { PdfCompressor } from "@/components/tools/PdfCompressor";
import {
  MergePdf,
  SplitPdf,
  RotatePdf,
  DeletePdfPages,
  ExtractPdfPages,
  ReorderPdfPages,
} from "@/components/tools/pdf/PdfOrganizeTools";
import {
  JpgToPdf,
  PngToPdf,
  ImageToPdf,
  TextToPdf,
  AddPageNumbersToPdf,
  AddWatermarkToPdf,
} from "@/components/tools/pdf/PdfCreateTools";
import { PdfToJpg, PdfToPng } from "@/components/tools/pdf/PdfConvertTools";
import {
  WebpToJpgConverter,
  JpgToWebpConverter,
  PngToWebpConverter,
} from "@/components/tools/image/FormatConverters";
import {
  CompressImage,
  CompressJpg,
  CompressPng,
  ResizeImageTool,
  CropImageTool,
  RotateImageTool,
  FlipImageTool,
} from "@/components/tools/image/ImageBatchTools";
import { HeicToJpg } from "@/components/tools/image/HeicToJpg";
import { ColorPicker } from "@/components/tools/ColorPicker";
import { LoremIpsumGenerator } from "@/components/tools/LoremIpsumGenerator";
import {
  GstInvoiceGenerator,
  QuotationEstimateGenerator,
  DeliveryChallanGenerator,
  CreditNoteGenerator,
} from "@/components/tools/business/GstDocumentBuilder";
import { GstCalculator } from "@/components/tools/business/GstCalculator";
import { ReverseGstCalculator } from "@/components/tools/business/ReverseGstCalculator";
import { AmountInWords } from "@/components/tools/business/AmountInWords";
import { HsnSacFinder } from "@/components/tools/business/HsnSacFinder";
import { GstinChecker } from "@/components/tools/business/GstinChecker";
import { BarcodeLabelMaker } from "@/components/tools/business/BarcodeLabelMaker";
import {
  SvgToPng,
  PassportPhotoMaker,
  AddTextToImage,
  AddWatermarkToImage,
  ImageColorPicker,
  RemoveExifData,
} from "@/components/tools/image/ImageCreativeTools";
import {
  QrCodeGenerator,
  WifiQrCodeGenerator,
  UpiQrCodeGenerator,
  WhatsappQrCodeGenerator,
  QrCodeScanner,
  BarcodeGenerator,
  WhatsappLinkGenerator,
} from "@/components/tools/qr/QrBatchTools";
import {
  TimezoneConverter,
  CountdownTimer,
  Stopwatch,
  PomodoroTimer,
} from "@/components/tools/utilities/TimeBatchTools";
import {
  MetaTagGenerator,
  OpenGraphTagGenerator,
  RobotsTxtGenerator,
  UtmLinkBuilder,
} from "@/components/tools/seo/SeoBatchTools";
import {
  RandomNamePicker,
  WheelSpinner,
  CoinFlip,
  DiceRoller,
} from "@/components/tools/utilities/FunBatchTools";
import { Base64ToImage } from "@/components/tools/image/Base64ToImage";
import {
  CagrCalculator,
  CgpaToPercentageCalculator,
  CompoundInterestCalculator,
  EmiCalculator,
  FdCalculator,
  IncomeTaxCalculatorIndia,
  LoanCalculator,
  LumpsumCalculator,
  MarkupCalculator,
  PpfCalculator,
  ProfitMarginCalculator,
  RdCalculator,
  SimpleInterestCalculator,
  SipCalculator,
} from "@/components/tools/utilities/FinanceBatchTools";
import {
  RatioCalculator,
  ScientificCalculator,
} from "@/components/tools/utilities/MathBatchTools";
import {
  AddDaysToDateCalculator,
  DaysBetweenDatesCalculator,
} from "@/components/tools/utilities/DateBatchTools";
import {
  InvoiceGenerator,
  QuotationGenerator,
  ReceiptGenerator,
  RentReceiptGenerator,
} from "@/components/tools/business/GenericDocumentTools";
import { AmountInWordsConverter } from "@/components/tools/business/AmountInWordsConverter";
import { GradientGenerator } from "@/components/tools/design/GradientGenerator";
import {
  CropPdf,
  EditPdfMetadata,
  FlattenPdf,
  ProtectPdfWithPassword,
  RemovePdfMetadata,
  ResizePdfPages,
  SignPdf,
  UnlockPdf,
} from "@/components/tools/pdf/PdfEditTools";
import {
  CombinePdfPagesOnOneSheet,
  ExtractImagesFromPdf,
  PdfToGrayscale,
  PdfToText,
} from "@/components/tools/pdf/PdfExtractTools";
import {
  AvifToJpg,
  HeicToPng,
  JpgToAvif,
} from "@/components/tools/image/ImageFormatBatch7";
import {
  AddBorderToImage,
  BlurImage,
  ExtractColorsFromImage,
  ImageToGrayscale,
  InvertImageColors,
  PixelateImage,
  RoundImageCorners,
} from "@/components/tools/image/ImageEffectsTools";
import {
  ExifViewer,
  MemeGenerator,
  PhotoCollageMaker,
} from "@/components/tools/image/ImageCreativeBatch7";
import {
  FancyTextGenerator,
  HtmlToMarkdown,
  KeywordDensityChecker,
  ListRandomizer,
  MorseCodeTranslator,
  ParagraphCounter,
  RandomWordGenerator,
  ReadabilityScoreChecker,
  RemoveAccentsTool,
  RemoveEmojisTool,
  ReverseTextTool,
  Rot13EncoderDecoder,
  SentenceCounter,
  TextRepeater,
  TextToHandwriting,
  TextToListConverter,
  TextToMorseCode,
  TextToSpeech,
  UpsideDownTextGenerator,
} from "@/components/tools/text/TextPhase2Tools";
import {
  AesEncryptDecryptText,
  BcryptGenerator,
  HmacGenerator,
  PassphraseGenerator,
  RandomPinGenerator,
  TotpCodeGenerator,
} from "@/components/tools/security/SecurityPhase2Tools";
import {
  ChmodCalculator,
  CronExpressionExplainer,
  CurlToFetchConverter,
  GitignoreGenerator,
  HtmlEntityEncoderDecoder,
  HtmlMinifier,
  HttpStatusCodesReference,
  JsonDiffTool,
  JsonEscapeUnescape,
  JsonPathTester,
  JsonToXmlTool,
  QueryStringParser,
  SvgOptimizer,
  UlidGenerator,
  UrlParser,
  UserAgentParser,
  XmlToJsonTool,
} from "@/components/tools/developer/DeveloperPhase2Tools";
import {
  BorderRadiusGenerator,
  CssGridGenerator,
  FlexboxGenerator,
  GlassmorphismGenerator,
} from "@/components/tools/developer/CssLayoutPhase2Tools";
import {
  ColorShadesGenerator,
  MeshGradientGenerator,
  PlaceholderImageGenerator,
  SvgPatternGenerator,
} from "@/components/tools/design/DesignPhase2Tools";
import {
  AcresToSquareFeetTool,
  BmrCalculator,
  CalorieCalculator,
  CookingMeasurementConverter,
  CupsToGramsTool,
  FractionCalculator,
  GcdLcmCalculator,
  GradeCalculator,
  PercentageToCgpaCalculator,
  PermutationCombinationCalculator,
  PrimeNumberChecker,
  QuadraticEquationSolver,
  ShoeSizeConverter,
  SpeedConverter,
  SqFtToSqMTool,
  StandardDeviationCalculator,
  TimeConverter,
  WaterIntakeCalculator,
} from "@/components/tools/utilities/ConvertersAndMathPhase2Tools";
import {
  BreakEvenCalculator,
  GratuityCalculator,
  HraCalculator,
  InflationCalculator,
  MortgageCalculator,
  SalaryCalculatorIndia,
  TdsCalculator,
} from "@/components/tools/utilities/FinancePhase2Tools";
import {
  GifMaker,
  IcoConverter,
  ImageToAsciiArt,
  SocialMediaImageResizer,
  SplitGifFrames,
} from "@/components/tools/image/ImagePhase2Tools";
import {
  BarcodeScanner,
  EmailQrCodeGenerator,
  SmsQrCodeGenerator,
  TextToQrCode,
  VcardQrCodeGenerator,
} from "@/components/tools/qr/QrPhase2Tools";
import {
  PanNumberValidator,
  PurchaseOrderGenerator,
  SalarySlipGenerator,
} from "@/components/tools/business/BusinessPhase2Tools";
import {
  BusinessDaysCalculator,
  CalendarGenerator,
  FaqSchemaGenerator,
  RandomTeamGenerator,
  SchemaMarkupGenerator,
  SecretSantaGenerator,
  SitemapXmlGenerator,
  WeekNumberCalculator,
  WorldClock,
  YesOrNoPicker,
} from "@/components/tools/utilities/MiscPhase2Tools";
import {
  ComparePdfs,
  HtmlToPdf,
  OcrPdf,
  RepairPdf,
} from "@/components/tools/pdf/PdfPhase3Tools";
import {
  MicrophoneTest,
  ScreenRecorder,
  VoiceRecorder,
  WebcamTest,
} from "@/components/tools/media/MediaPhase2Tools";
import {
  AppIconGenerator,
  ClothingSizeConverter,
  HtaccessGenerator,
  ImageUpscaler,
  MatrixCalculator,
  SocialPostPreview,
  SpeechToText,
} from "@/components/tools/utilities/MiscPhase3Tools";
import {
  CompressAudio,
  CompressVideo,
  GifToMp4,
  Mp3ToWav,
  Mp4ToWebm,
  MuteVideo,
  TrimAudio,
  TrimVideo,
  VideoToGif,
  VideoToMp3,
  WavToMp3,
} from "@/components/tools/media/FfmpegMediaTools";

const TOOL_COMPONENTS: Record<string, ComponentType> = {
  "json-formatter": JsonFormatter,
  "json-validator": JsonValidator,
  "json-minifier": JsonMinifier,
  "json-to-csv": JsonToCsv,
  "csv-to-json": CsvToJson,
  "json-to-yaml": JsonToYaml,
  "yaml-to-json": YamlToJson,
  "json-to-typescript": JsonToTypeScript,
  "xml-formatter": XmlFormatter,
  "html-formatter": HtmlFormatter,
  "css-formatter": CssFormatter,
  "css-minifier": CssMinifier,
  "javascript-formatter": JavascriptFormatter,
  "javascript-minifier": JavascriptMinifier,
  "sql-formatter": SqlFormatter,
  "regex-tester": RegexTester,
  "base64-encoder-decoder": Base64EncoderDecoder,
  "url-encoder-decoder": UrlEncoderDecoder,
  "jwt-decoder": JwtDecoder,
  "uuid-generator": UuidGenerator,
  "unix-timestamp-converter": UnixTimestampConverter,
  "cron-expression-generator": CronExpressionGenerator,
  "diff-checker": DiffChecker,
  "markdown-table-generator": MarkdownTableGenerator,
  "number-base-converter": NumberBaseConverter,
  "px-to-rem-converter": PxToRemConverter,
  "css-gradient-generator": CssGradientGenerator,
  "box-shadow-generator": BoxShadowGenerator,
  "word-counter": WordCounter,
  "character-counter": CharacterCounter,
  "case-converter": CaseConverter,
  "remove-duplicate-lines": RemoveDuplicateLines,
  "sort-lines": SortLines,
  "remove-extra-spaces": RemoveExtraSpaces,
  "remove-line-breaks": RemoveLineBreaks,
  "find-and-replace-text": FindReplaceText,
  "text-diff-checker": DiffChecker,
  "slug-generator": SlugGenerator,
  "text-to-binary": TextToBinary,
  "binary-to-text": BinaryToText,
  "reading-time-calculator": ReadingTimeCalculator,
  "markdown-editor": MarkdownEditor,
  "markdown-to-html": MarkdownToHtml,
  "password-generator": PasswordGenerator,
  "password-strength-checker": PasswordStrengthChecker,
  "random-string-generator": RandomStringGenerator,
  "random-number-generator": RandomNumberGenerator,
  "hash-generator": HashGenerator,
  "md5-generator": Md5Generator,
  "sha256-generator": Sha256Generator,
  "file-hash-checker": FileHashChecker,
  "unit-converter": UnitConverter,
  "length-converter": LengthConverter,
  "weight-converter": WeightConverter,
  "temperature-converter": TemperatureConverter,
  "area-converter": AreaConverter,
  "volume-converter": VolumeConverter,
  "data-storage-converter": DataStorageConverter,
  "number-to-words": NumberToWordsTool,
  "roman-numeral-converter": RomanNumeralConverter,
  "decimal-to-fraction": DecimalToFractionTool,
  "fraction-to-decimal": FractionToDecimalTool,
  "hex-to-rgb": HexToRgbTool,
  "rgb-to-hex": RgbToHexTool,
  "color-converter": ColorConverterTool,
  "percentage-calculator": PercentageCalculator,
  "percentage-change-calculator": PercentageChangeCalculator,
  "discount-calculator": DiscountCalculator,
  "tip-calculator": TipCalculator,
  "average-calculator": AverageCalculator,
  "aspect-ratio-calculator": AspectRatioCalculatorTool,
  "bmi-calculator": BmiCalculator,
  "age-calculator": AgeCalculator,
  "date-difference-calculator": DateDifferenceCalculator,
  "color-palette-generator": ColorPaletteGenerator,
  "color-contrast-checker": ColorContrastChecker,
  "link-to-qr-generator": QrGenerator,
  "image-converter": ImageConverter,
  "png-to-jpg": PngToJpgConverter,
  "jpg-to-png": JpgToPngConverter,
  "webp-to-png": WebpToPngConverter,
  "image-compressor": ImageCompressor,
  "image-resizer": ImageResizer,
  "image-cropper": ImageCropper,
  "rotate-flip-image": RotateFlipImage,
  "favicon-generator": FaviconGenerator,
  "image-to-base64": ImageToBase64,
  "background-remover": BackgroundRemover,
  "background-color-changer": BackgroundColorChanger,
  "png-background-remover": PngBackgroundRemover,
  "compress-pdf": PdfCompressor,
  "color-picker": ColorPicker,
  "lorem-ipsum-generator": LoremIpsumGenerator,
  "gst-invoice-generator": GstInvoiceGenerator,
  "gst-calculator": GstCalculator,
  "reverse-gst-calculator": ReverseGstCalculator,
  "amount-in-words": AmountInWords,
  "quotation-estimate-generator": QuotationEstimateGenerator,
  "delivery-challan-generator": DeliveryChallanGenerator,
  "credit-note-generator": CreditNoteGenerator,
  "hsn-sac-code-finder": HsnSacFinder,
  "gstin-format-checker": GstinChecker,
  "barcode-label-maker": BarcodeLabelMaker,
  "merge-pdf": MergePdf,
  "split-pdf": SplitPdf,
  "rotate-pdf": RotatePdf,
  "delete-pdf-pages": DeletePdfPages,
  "extract-pdf-pages": ExtractPdfPages,
  "reorder-pdf-pages": ReorderPdfPages,
  "jpg-to-pdf": JpgToPdf,
  "png-to-pdf": PngToPdf,
  "image-to-pdf": ImageToPdf,
  "text-to-pdf": TextToPdf,
  "pdf-to-jpg": PdfToJpg,
  "pdf-to-png": PdfToPng,
  "add-page-numbers-to-pdf": AddPageNumbersToPdf,
  "add-watermark-to-pdf": AddWatermarkToPdf,
  "compress-image": CompressImage,
  "compress-jpg": CompressJpg,
  "compress-png": CompressPng,
  "resize-image": ResizeImageTool,
  "crop-image": CropImageTool,
  "rotate-image": RotateImageTool,
  "flip-image": FlipImageTool,
  "webp-to-jpg": WebpToJpgConverter,
  "jpg-to-webp": JpgToWebpConverter,
  "png-to-webp": PngToWebpConverter,
  "heic-to-jpg": HeicToJpg,
  "svg-to-png": SvgToPng,
  "passport-photo-maker": PassportPhotoMaker,
  "add-text-to-image": AddTextToImage,
  "add-watermark-to-image": AddWatermarkToImage,
  "image-color-picker": ImageColorPicker,
  "remove-exif-data": RemoveExifData,
  "qr-code-generator": QrCodeGenerator,
  "wifi-qr-code-generator": WifiQrCodeGenerator,
  "upi-qr-code-generator": UpiQrCodeGenerator,
  "whatsapp-qr-code-generator": WhatsappQrCodeGenerator,
  "qr-code-scanner": QrCodeScanner,
  "barcode-generator": BarcodeGenerator,
  "whatsapp-link-generator": WhatsappLinkGenerator,
  "timezone-converter": TimezoneConverter,
  "countdown-timer": CountdownTimer,
  "stopwatch": Stopwatch,
  "pomodoro-timer": PomodoroTimer,
  "meta-tag-generator": MetaTagGenerator,
  "open-graph-tag-generator": OpenGraphTagGenerator,
  "robots-txt-generator": RobotsTxtGenerator,
  "utm-link-builder": UtmLinkBuilder,
  "random-name-picker": RandomNamePicker,
  "wheel-spinner": WheelSpinner,
  "coin-flip": CoinFlip,
  "dice-roller": DiceRoller,
  "base64-to-image": Base64ToImage,
  "scientific-calculator": ScientificCalculator,
  "cgpa-to-percentage-calculator": CgpaToPercentageCalculator,
  "emi-calculator": EmiCalculator,
  "loan-calculator": LoanCalculator,
  "sip-calculator": SipCalculator,
  "fd-calculator": FdCalculator,
  "compound-interest-calculator": CompoundInterestCalculator,
  "simple-interest-calculator": SimpleInterestCalculator,
  "cagr-calculator": CagrCalculator,
  "income-tax-calculator-india": IncomeTaxCalculatorIndia,
  "profit-margin-calculator": ProfitMarginCalculator,
  "invoice-generator": InvoiceGenerator,
  "quotation-generator": QuotationGenerator,
  "receipt-generator": ReceiptGenerator,
  "rent-receipt-generator": RentReceiptGenerator,
  "amount-in-words-converter": AmountInWordsConverter,
  "days-between-dates-calculator": DaysBetweenDatesCalculator,
  "gradient-generator": GradientGenerator,
  "rd-calculator": RdCalculator,
  "lumpsum-calculator": LumpsumCalculator,
  "ppf-calculator": PpfCalculator,
  "markup-calculator": MarkupCalculator,
  "ratio-calculator": RatioCalculator,
  "add-days-to-date-calculator": AddDaysToDateCalculator,
  "sign-pdf": SignPdf,
  "crop-pdf": CropPdf,
  "resize-pdf-pages": ResizePdfPages,
  "pdf-to-text": PdfToText,
  "pdf-to-grayscale": PdfToGrayscale,
  "flatten-pdf": FlattenPdf,
  "edit-pdf-metadata": EditPdfMetadata,
  "remove-pdf-metadata": RemovePdfMetadata,
  "extract-images-from-pdf": ExtractImagesFromPdf,
  "combine-pdf-pages-on-one-sheet": CombinePdfPagesOnOneSheet,
  "protect-pdf-with-password": ProtectPdfWithPassword,
  "unlock-pdf": UnlockPdf,
  "heic-to-png": HeicToPng,
  "avif-to-jpg": AvifToJpg,
  "jpg-to-avif": JpgToAvif,
  "blur-image": BlurImage,
  "pixelate-image": PixelateImage,
  "image-to-grayscale": ImageToGrayscale,
  "invert-image-colors": InvertImageColors,
  "round-image-corners": RoundImageCorners,
  "add-border-to-image": AddBorderToImage,
  "extract-colors-from-image": ExtractColorsFromImage,
  "exif-viewer": ExifViewer,
  "photo-collage-maker": PhotoCollageMaker,
  "meme-generator": MemeGenerator,
  "sentence-counter": SentenceCounter,
  "paragraph-counter": ParagraphCounter,
  "reverse-text": ReverseTextTool,
  "text-repeater": TextRepeater,
  "upside-down-text": UpsideDownTextGenerator,
  "fancy-text-generator": FancyTextGenerator,
  "text-to-morse-code": TextToMorseCode,
  "morse-code-translator": MorseCodeTranslator,
  "rot13-encoder-decoder": Rot13EncoderDecoder,
  "remove-accents": RemoveAccentsTool,
  "remove-emojis": RemoveEmojisTool,
  "readability-score-checker": ReadabilityScoreChecker,
  "keyword-density-checker": KeywordDensityChecker,
  "text-to-list": TextToListConverter,
  "list-randomizer": ListRandomizer,
  "random-word-generator": RandomWordGenerator,
  "html-to-markdown": HtmlToMarkdown,
  "text-to-handwriting": TextToHandwriting,
  "text-to-speech": TextToSpeech,
  "passphrase-generator": PassphraseGenerator,
  "random-pin-generator": RandomPinGenerator,
  "hmac-generator": HmacGenerator,
  "bcrypt-generator": BcryptGenerator,
  "aes-encrypt-decrypt-text": AesEncryptDecryptText,
  "totp-code-generator": TotpCodeGenerator,
  "json-to-xml": JsonToXmlTool,
  "xml-to-json": XmlToJsonTool,
  "json-diff": JsonDiffTool,
  "json-path-tester": JsonPathTester,
  "html-minifier": HtmlMinifier,
  "html-entity-encoder-decoder": HtmlEntityEncoderDecoder,
  "ulid-generator": UlidGenerator,
  "cron-expression-explainer": CronExpressionExplainer,
  "user-agent-parser": UserAgentParser,
  "http-status-codes": HttpStatusCodesReference,
  "chmod-calculator": ChmodCalculator,
  "gitignore-generator": GitignoreGenerator,
  "curl-to-fetch": CurlToFetchConverter,
  "query-string-parser": QueryStringParser,
  "url-parser": UrlParser,
  "escape-unescape-json-string": JsonEscapeUnescape,
  "svg-optimizer": SvgOptimizer,
  "border-radius-generator": BorderRadiusGenerator,
  "flexbox-generator": FlexboxGenerator,
  "css-grid-generator": CssGridGenerator,
  "glassmorphism-generator": GlassmorphismGenerator,
  "color-shades-generator": ColorShadesGenerator,
  "mesh-gradient-generator": MeshGradientGenerator,
  "placeholder-image-generator": PlaceholderImageGenerator,
  "svg-pattern-generator": SvgPatternGenerator,
  "speed-converter": SpeedConverter,
  "time-converter": TimeConverter,
  "cooking-measurement-converter": CookingMeasurementConverter,
  "cups-to-grams": CupsToGramsTool,
  "shoe-size-converter": ShoeSizeConverter,
  "acres-to-square-feet": AcresToSquareFeetTool,
  "sq-ft-to-sq-m": SqFtToSqMTool,
  "fraction-calculator": FractionCalculator,
  "grade-calculator": GradeCalculator,
  "percentage-to-cgpa-calculator": PercentageToCgpaCalculator,
  "bmr-calculator": BmrCalculator,
  "calorie-calculator": CalorieCalculator,
  "water-intake-calculator": WaterIntakeCalculator,
  "prime-number-checker": PrimeNumberChecker,
  "gcd-lcm-calculator": GcdLcmCalculator,
  "quadratic-equation-solver": QuadraticEquationSolver,
  "standard-deviation-calculator": StandardDeviationCalculator,
  "permutation-combination-calculator": PermutationCombinationCalculator,
  "mortgage-calculator": MortgageCalculator,
  "inflation-calculator": InflationCalculator,
  "hra-calculator": HraCalculator,
  "gratuity-calculator": GratuityCalculator,
  "salary-calculator-india": SalaryCalculatorIndia,
  "tds-calculator": TdsCalculator,
  "break-even-calculator": BreakEvenCalculator,
  "gif-maker": GifMaker,
  "split-gif-frames": SplitGifFrames,
  "image-to-ascii-art": ImageToAsciiArt,
  "social-media-image-resizer": SocialMediaImageResizer,
  "ico-converter": IcoConverter,
  "vcard-qr-code-generator": VcardQrCodeGenerator,
  "email-qr-code-generator": EmailQrCodeGenerator,
  "sms-qr-code-generator": SmsQrCodeGenerator,
  "text-to-qr-code": TextToQrCode,
  "barcode-scanner": BarcodeScanner,
  "purchase-order-generator": PurchaseOrderGenerator,
  "salary-slip-generator": SalarySlipGenerator,
  "hsn-code-finder": HsnSacFinder,
  "gstin-validator": GstinChecker,
  "pan-number-validator": PanNumberValidator,
  "business-days-calculator": BusinessDaysCalculator,
  "world-clock": WorldClock,
  "calendar-generator": CalendarGenerator,
  "week-number-calculator": WeekNumberCalculator,
  "schema-markup-generator": SchemaMarkupGenerator,
  "faq-schema-generator": FaqSchemaGenerator,
  "sitemap-xml-generator": SitemapXmlGenerator,
  "random-team-generator": RandomTeamGenerator,
  "secret-santa-generator": SecretSantaGenerator,
  "yes-or-no-picker": YesOrNoPicker,
  "repair-pdf": RepairPdf,
  "compare-pdfs": ComparePdfs,
  "ocr-pdf": OcrPdf,
  "html-to-pdf": HtmlToPdf,
  "remove-background": BackgroundRemover,
  "image-upscaler": ImageUpscaler,
  "speech-to-text": SpeechToText,
  "htaccess-generator": HtaccessGenerator,
  "clothing-size-converter": ClothingSizeConverter,
  "matrix-calculator": MatrixCalculator,
  "app-icon-generator": AppIconGenerator,
  "social-post-preview": SocialPostPreview,
  "voice-recorder": VoiceRecorder,
  "screen-recorder": ScreenRecorder,
  "microphone-test": MicrophoneTest,
  "webcam-test": WebcamTest,
  "compress-video": CompressVideo,
  "trim-video": TrimVideo,
  "video-to-mp3": VideoToMp3,
  "video-to-gif": VideoToGif,
  "gif-to-mp4": GifToMp4,
  "mp4-to-webm": Mp4ToWebm,
  "mute-video": MuteVideo,
  "compress-audio": CompressAudio,
  "trim-audio": TrimAudio,
  "mp3-to-wav": Mp3ToWav,
  "wav-to-mp3": WavToMp3,
};

export function generateStaticParams() {
  return TOOLS.map((tool) => ({ slug: tool.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tool = getToolBySlug(slug);
  if (!tool) {
    return { title: "Tool Not Found" };
  }
  const toolPath = `/${tool.slug}`;
  const toolUrl = new URL(toolPath, SITE_URL).toString();
  return {
    title: tool.seoTitle,
    description: tool.seoDescription,
    keywords: tool.keywords,
    alternates: {
      canonical: toolPath,
    },
    openGraph: {
      title: tool.seoTitle,
      description: tool.seoDescription,
      url: toolUrl,
      siteName: "tooldrop",
      type: "website",
      images: [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt: "tooldrop — Free, private online tools",
        },
      ],
    },
  };
}

export default async function RootToolPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tool = getToolBySlug(slug);
  const ToolComponent = TOOL_COMPONENTS[slug];

  if (!tool || !ToolComponent) {
    notFound();
  }

  const toolPath = `/${tool.slug}`;
  const toolUrl = new URL(toolPath, SITE_URL).toString();
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: tool.name,
        url: toolUrl,
        description: tool.seoDescription,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Any",
        browserRequirements: "Requires JavaScript and a modern web browser.",
        isAccessibleForFree: true,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "tooldrop",
            item: SITE_URL.toString(),
          },
          {
            "@type": "ListItem",
            position: 2,
            name: tool.name,
            item: toolUrl,
          },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: tool.faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }}
      />
      <ToolLayout tool={tool}>
        <ToolComponent />
      </ToolLayout>
    </>
  );
}
